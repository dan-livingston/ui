import { expect } from 'vitest';
import { middleOf, rect } from './rect.js';

/** How far the strokes drawn in `element` run in all, zero when it draws none. */
export const strokeLength = (element: Element) =>
	[...element.querySelectorAll<SVGGeometryElement>('path, line, polyline')].reduce(
		(total, shape) => total + shape.getTotalLength(),
		0
	);

/**
 * The box on screen, in CSS pixels, of the ink `shape` draws, stroke included, and the stroke's
 * width. `getBBox` measures the geometry alone in every engine, where `getBoundingClientRect` adds
 * the stroke in Firefox but not in Chromium. A round cap or join extends the ink half the stroke's
 * width past the geometry at each end.
 */
function inkOnScreen(shape: SVGGraphicsElement) {
	const matrix = shape.getScreenCTM()!;
	const stroke = parseFloat(getComputedStyle(shape).strokeWidth) * Math.hypot(matrix.a, matrix.b);
	const { x, y, width, height } = shape.getBBox();
	const corners = [new DOMPoint(x, y), new DOMPoint(x + width, y + height)].map((point) =>
		point.matrixTransform(matrix)
	);
	const xs = corners.map((point) => point.x);
	const ys = corners.map((point) => point.y);
	const ink = DOMRect.fromRect({
		x: Math.min(...xs) - stroke / 2,
		y: Math.min(...ys) - stroke / 2,
		width: Math.max(...xs) - Math.min(...xs) + stroke,
		height: Math.max(...ys) - Math.min(...ys) + stroke
	});
	return { ink, stroke };
}

/**
 * Expects `icon`, a chevron drawn beside text, to be as tall as `cap`, the text's cap height from
 * `capRect`, and centred on it; its ink to be centred in it, to span its width, and to be as long
 * as the cap height on its longer side; and its stroke to have round ends and be about as thick as
 * a regular stem, 0.07–0.11 of the font size.
 */
export function expectTextSizedIcon(icon: SVGSVGElement, cap: DOMRect): void {
	const box = rect(icon);
	expect(box.height).toBeCloseTo(cap.height, 0);
	expect(middleOf(box)).toBeCloseTo(middleOf(cap), 0);
	const path = icon.querySelector('path')!;
	const { ink, stroke } = inkOnScreen(path);
	expect(middleOf(ink)).toBeCloseTo(middleOf(box), 0);
	// Ink across the box's whole width leaves the box no blank side to widen a gap beside it.
	expect(ink.left).toBeCloseTo(box.left, 0);
	expect(ink.right).toBeCloseTo(box.right, 0);
	expect(Math.max(ink.width, ink.height)).toBeCloseTo(cap.height, 0);
	const { fontSize, strokeLinecap, strokeLinejoin } = getComputedStyle(path);
	expect([strokeLinecap, strokeLinejoin]).toEqual(['round', 'round']);
	const ems = stroke / parseFloat(fontSize);
	expect(ems).toBeGreaterThan(0.07);
	expect(ems).toBeLessThan(0.11);
}
