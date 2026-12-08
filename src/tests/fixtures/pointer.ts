import { defineBrowserCommand } from '@vitest/browser-playwright';

export interface Point {
	x: number;
	y: number;
}

/**
 * Moves the pointer through `points`, given in the test page's coordinates, about a pixel at a
 * time, or in `steps` moves between points. It runs as one command, so the moves land
 * milliseconds apart: no round trip to the test falls between them, as it would between two
 * `userEvent.hover` calls.
 */
export const movePointer = defineBrowserCommand<[Point[], number?]>(
	async ({ page, iframe }, points, steps) => {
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
				steps: steps ?? Math.max(1, Math.ceil(distance))
			});
			from = point;
		}
	}
);

declare module 'vitest/browser' {
	interface BrowserCommands {
		movePointer: (points: Point[], steps?: number) => Promise<void>;
	}
}
