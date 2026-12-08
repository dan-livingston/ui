import { onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';

/** Emulates forced colors mode (Windows High Contrast) until the current test finishes. */
export async function forceColors(): Promise<void> {
	await commands.emulateForcedColors('active');
	onTestFinished(() => commands.emulateForcedColors('none'));
}

/** The colors the given system color keywords resolve to on this page. */
export function systemColors(...keywords: string[]): string[] {
	return keywords.map((keyword) => resolvedColor(keyword));
}

/** The color `value`, such as a `light-dark()` color, resolves to under `scheme`, or the page's own. */
export function resolvedColor(value: string, scheme?: 'light' | 'dark'): string {
	const probe = document.body.appendChild(document.createElement('div'));
	if (scheme) probe.style.colorScheme = scheme;
	probe.style.color = value;
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}
