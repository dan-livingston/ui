import { describe, expect, it } from 'vitest';
import {
	areaForKey,
	hexOf,
	hsvOf,
	oklchOf,
	parseHex,
	pureHue
} from '#lib/color-picker/color-picker.js';

describe('parseHex', () => {
	it.each([
		['#3366cc', '#3366cc'],
		['#3366CC', '#3366cc'],
		['3366cc', '#3366cc'],
		['#36c', '#3366cc'],
		['36C', '#3366cc'],
		['  #3366cc  ', '#3366cc']
	])('reads %j as %s', (text, hex) => {
		expect(parseHex(text)).toBe(hex);
	});

	it.each([
		'',
		'#',
		'#12',
		'#1234',
		'#12345',
		'#1234567',
		'#33666g',
		'blue',
		'##3366cc',
		undefined
	])('reads %j as no color', (text) => {
		expect(parseHex(text)).toBeUndefined();
	});
});

describe('hexOf', () => {
	it.each([
		[{ hue: 0, saturation: 100, brightness: 100 }, '#ff0000'],
		[{ hue: 60, saturation: 100, brightness: 100 }, '#ffff00'],
		[{ hue: 120, saturation: 100, brightness: 100 }, '#00ff00'],
		[{ hue: 180, saturation: 100, brightness: 100 }, '#00ffff'],
		[{ hue: 240, saturation: 100, brightness: 100 }, '#0000ff'],
		[{ hue: 300, saturation: 100, brightness: 100 }, '#ff00ff'],
		[{ hue: 360, saturation: 100, brightness: 100 }, '#ff0000'],
		[{ hue: 220, saturation: 75, brightness: 80 }, '#3366cc'],
		[{ hue: 30, saturation: 50, brightness: 50 }, '#806040'],
		[{ hue: 200, saturation: 0, brightness: 100 }, '#ffffff'],
		[{ hue: 200, saturation: 0, brightness: 50 }, '#808080'],
		[{ hue: 200, saturation: 100, brightness: 0 }, '#000000']
	])('writes %j as %s', (hsv, hex) => {
		expect(hexOf(hsv)).toBe(hex);
	});

	it('keeps saturation and brightness within 0 to 100', () => {
		expect(hexOf({ hue: 0, saturation: 150, brightness: 120 })).toBe('#ff0000');
		expect(hexOf({ hue: 0, saturation: -10, brightness: -10 })).toBe('#000000');
	});

	it('reads a negative hue round the circle', () => {
		expect(hexOf({ hue: -120, saturation: 100, brightness: 100 })).toBe('#0000ff');
	});
});

describe('pureHue', () => {
	it('is the hue at full saturation and brightness', () => {
		expect(pureHue(120)).toBe('#00ff00');
	});
});

describe('hsvOf', () => {
	it.each([
		['#ff0000', { hue: 0, saturation: 100, brightness: 100 }],
		['#00ff00', { hue: 120, saturation: 100, brightness: 100 }],
		['#0000ff', { hue: 240, saturation: 100, brightness: 100 }],
		['#ff00ff', { hue: 300, saturation: 100, brightness: 100 }],
		['#806040', { hue: 30, saturation: 50, brightness: 50.19607843137255 }]
	])('reads %s', (hex, hsv) => {
		const read = hsvOf(hex);
		expect(read.hue).toBeCloseTo(hsv.hue, 9);
		expect(read.saturation).toBeCloseTo(hsv.saturation, 9);
		expect(read.brightness).toBeCloseTo(hsv.brightness, 9);
	});

	it('reads a color with more blue than green past 300 degrees', () => {
		expect(hsvOf('#ff0080').hue).toBeCloseTo(329.88, 2);
	});

	it.each(['#3366cc', '#806040', '#0d9488', '#fedcba', '#010203'])(
		'reads %s back to the same hex',
		(hex) => {
			expect(hexOf(hsvOf(hex))).toBe(hex);
		}
	);

	it('gives a gray no saturation and the hue 0', () => {
		expect(hsvOf('#808080')).toEqual({ hue: 0, saturation: 0, brightness: 50.19607843137255 });
	});

	it('takes a gray’s hue from the fallback, keeping its own saturation', () => {
		const fallback = { hue: 200, saturation: 60, brightness: 30 };

		expect(hsvOf('#808080', fallback)).toEqual({
			hue: 200,
			saturation: 0,
			brightness: 50.19607843137255
		});
	});

	it('takes black’s hue and saturation from the fallback', () => {
		const fallback = { hue: 200, saturation: 60, brightness: 30 };

		expect(hsvOf('#000000', fallback)).toEqual({ hue: 200, saturation: 60, brightness: 0 });
	});

	it('keeps a hued color’s own hue and saturation over the fallback', () => {
		const read = hsvOf('#ff0000', { hue: 200, saturation: 10, brightness: 10 });

		expect(read).toEqual({ hue: 0, saturation: 100, brightness: 100 });
	});
});

describe('oklchOf', () => {
	// Reference values from the CSS Color 4 sample code, rounded as oklchOf rounds.
	it.each([
		['#ff0000', 'oklch(62.8% 0.2577 29.23)'],
		['#00ff00', 'oklch(86.64% 0.2948 142.5)'],
		['#0000ff', 'oklch(45.2% 0.3132 264.05)']
	])('writes %s as %s', (hex, oklch) => {
		expect(oklchOf(hex)).toBe(oklch);
	});

	it.each([
		['#ffffff', 'oklch(100% 0 none)'],
		['#000000', 'oklch(0% 0 none)'],
		['#808080', 'oklch(59.99% 0 none)']
	])('gives the gray %s the hue none', (hex, oklch) => {
		expect(oklchOf(hex)).toBe(oklch);
	});
});

describe('areaForKey', () => {
	const hsv = { hue: 200, saturation: 40.4, brightness: 70.6 };

	it.each([
		['ArrowRight', 41, 71],
		['ArrowLeft', 39, 71],
		['ArrowUp', 40, 72],
		['ArrowDown', 40, 70],
		['PageUp', 40, 81],
		['PageDown', 40, 61],
		['Home', 0, 71],
		['End', 100, 71]
	])('moves with %s from whole percents', (key, saturation, brightness) => {
		expect(areaForKey(key, hsv, 'ltr')).toEqual({ hue: 200, saturation, brightness });
	});

	it('swaps the left and right arrows in right-to-left text', () => {
		expect(areaForKey('ArrowLeft', hsv, 'rtl')?.saturation).toBe(41);
		expect(areaForKey('ArrowRight', hsv, 'rtl')?.saturation).toBe(39);
	});

	it('keeps the up and down arrows in right-to-left text', () => {
		expect(areaForKey('ArrowUp', hsv, 'rtl')?.brightness).toBe(72);
	});

	it.each([
		['ArrowRight', { saturation: 100, brightness: 50 }, { saturation: 100, brightness: 50 }],
		['ArrowLeft', { saturation: 0, brightness: 50 }, { saturation: 0, brightness: 50 }],
		['PageUp', { saturation: 50, brightness: 95 }, { saturation: 50, brightness: 100 }],
		['PageDown', { saturation: 50, brightness: 5 }, { saturation: 50, brightness: 0 }]
	])('stops %s at the edge of the area', (key, from, to) => {
		expect(areaForKey(key, { hue: 10, ...from }, 'ltr')).toEqual({ hue: 10, ...to });
	});

	it('ignores keys it does not handle', () => {
		expect(areaForKey('Tab', hsv, 'ltr')).toBeUndefined();
		expect(areaForKey('a', hsv, 'ltr')).toBeUndefined();
	});
});
