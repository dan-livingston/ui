/**
 * Rewrites the digits `locale` writes numbers in, such as `٢` in `ar-EG` or `۵` in `fa`, as ASCII
 * digits, leaving every other character, ASCII digits included, as it is.
 */
export function asciiDigits(locale: string): (text: string) => string {
	const format = new Intl.NumberFormat(locale, { useGrouping: false });
	const digits = new Map(
		Array.from({ length: 10 }, (_, digit) => [format.format(digit), String(digit)])
	);
	return (text) => [...text].map((char) => digits.get(char) ?? char).join('');
}
