/** A picture, all one color, 64px square unless sized, that loads in every engine without a request. */
export const picture = (color = 'oklch(60% 0.15 30)', { width = 64, height = 64 } = {}) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${color}"/></svg>`
	)}`;

/** A source no engine can decode, which fails to load without a request. */
export const brokenPicture = 'data:image/png;base64,AAAA';

/** Another such source, so a test can tell the two failures apart. */
export const otherBrokenPicture = 'data:image/png;base64,AAAB';
