import { onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';

/** Emulates forced colors mode (Windows High Contrast) until the current test finishes. */
export async function forceColors(): Promise<void> {
	await commands.emulateForcedColors('active');
	onTestFinished(() => commands.emulateForcedColors('none'));
}

/** The colors the given system color keywords resolve to on this page. */
export function systemColors(...keywords: string[]): string[] {
	const probe = document.body.appendChild(document.createElement('div'));
	const colors = keywords.map((keyword) => {
		probe.style.color = keyword;
		return getComputedStyle(probe).color;
	});
	probe.remove();
	return colors;
}
