/** How far the strokes drawn in `element` run in all, zero when it draws none. */
export const strokeLength = (element: Element) =>
	[...element.querySelectorAll<SVGGeometryElement>('path, line, polyline')].reduce(
		(total, shape) => total + shape.getTotalLength(),
		0
	);
