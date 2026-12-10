import { defineBrowserCommand } from '@vitest/browser-playwright';

export interface Point {
	x: number;
	y: number;
}

/**
 * Moves the pointer through `points`, given in the test page's coordinates, about ten pixels at a
 * time, or in `steps` moves between points. It runs as one command, so no round trip to the test
 * falls between the moves, as it would between two `userEvent.hover` calls. Each move is still a
 * round trip to the browser, so under a full run's load a move per pixel made a long drag outlast
 * the test's timeout: put a point wherever the pointer must land, such as inside a gap.
 */
export const movePointer = defineBrowserCommand<[Point[], number?]>(
	async ({ page, iframe }, points, steps) => {
		await moveThrough(page, iframe, points, steps);
	}
);

type MouseButton = 'left' | 'middle' | 'right';

/**
 * Presses `button`, the primary one unless given, at the first of `points`, drags through the rest
 * as `movePointer` moves, and releases it at the last.
 */
export const dragPointer = defineBrowserCommand<[Point[], MouseButton?]>(
	async ({ page, iframe }, points, button = 'left') => {
		const [start, ...rest] = points;
		await moveThrough(page, iframe, [start], 1);
		await page.mouse.down({ button });
		await moveThrough(page, iframe, [start, ...rest]);
		await page.mouse.up({ button });
	}
);

type CommandContext = Parameters<Parameters<typeof defineBrowserCommand>[0]>[0];

async function moveThrough(
	page: CommandContext['page'],
	iframe: CommandContext['iframe'],
	points: Point[],
	steps?: number
) {
	const frame = iframe.owner();
	const box = (await frame.boundingBox())!;
	const width = await frame.evaluate((element) => {
		return (element as HTMLIFrameElement).contentWindow!.innerWidth;
	});
	const scale = box.width / width;
	let from: Point | undefined;
	for (const point of points) {
		const distance = from ? Math.hypot(point.x - from.x, point.y - from.y) : 0;
		await page.mouse.move(box.x + point.x * scale, box.y + point.y * scale, {
			steps: steps ?? Math.max(1, Math.ceil(distance / 10))
		});
		from = point;
	}
}

declare module 'vitest/browser' {
	interface BrowserCommands {
		movePointer: (points: Point[], steps?: number) => Promise<void>;
		dragPointer: (points: Point[], button?: MouseButton) => Promise<void>;
	}
}
