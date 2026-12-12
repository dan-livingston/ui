export type Oklch = [l: number, c: number, h: number];

/**
 * The OKLCH color in an `oklch(L C H)` literal or computed value, lightness as a fraction whether
 * written as a percentage or not, and a `none` hue as 0.
 */
export function parseOklch(value: string): Oklch {
	const match = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+|none)\s*(?:\/[^)]*)?\)$/.exec(
		value.trim()
	);
	if (!match) throw new Error(`not an oklch() color: ${value}`);
	const lightness = Number(match[1]) / (match[2] ? 100 : 1);
	return [lightness, Number(match[3]), match[4] === 'none' ? 0 : Number(match[4])];
}
