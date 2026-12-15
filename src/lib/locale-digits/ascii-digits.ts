/** Whether `char` is a decimal digit in any script, such as `4`, `٤` or `४`. */
export const isDigit = (char: string) => /^\p{Nd}$/u.test(char);

/**
 * The ASCII digit for `char`, a decimal digit in any script, for text that has no locale to read
 * its digits from, as `asciiDigits` does. Unicode keeps each script's digits in runs of ten, zero
 * first, with adjacent runs only ever whole, so the distance from the start of the block of digits
 * gives the value.
 */
export function asciiDigit(char: string): string {
	let start = char.codePointAt(0)!;
	while (isDigit(String.fromCodePoint(start - 1))) start--;
	return String((char.codePointAt(0)! - start) % 10);
}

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
