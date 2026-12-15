import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';

/** The characters a code may hold: digits only, or ASCII letters and digits. */
export type OtpFieldCharacters = 'numeric' | 'alphanumeric';

/**
 * Attributes OtpField sets on its input itself; consumers can't override them. A `maxlength`
 * would cut a pasted `123-456` before the field cleans it up, a placeholder wouldn't show on the
 * invisible input, and a code isn't words to spellcheck.
 */
type OwnedInputAttribute =
	| 'role'
	| 'type'
	| 'value'
	| 'inputmode'
	| 'autocomplete'
	| 'placeholder'
	| 'maxlength'
	| 'spellcheck'
	| 'aria-invalid'
	| 'children'
	| `bind:${string}`;

interface OtpFieldOwnProps {
	label: string;
	value?: string;
	/** How many characters the code has, one box each. */
	length?: number;
	/**
	 * The characters the field takes. Others typed or pasted are dropped, so a pasted `123-456`
	 * becomes `123456`, and digits in another script, such as `٤`, become ASCII ones.
	 */
	characters?: OtpFieldCharacters;
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	/** Called with the new value on every edit, and when a form reset restores the value. */
	onchange?: (value: string) => void;
	/** Called with the code when an edit fills its last box, such as to submit it. */
	oncomplete?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface OtpFieldProps
	extends
		OtpFieldOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof OtpFieldOwnProps> {}

const isDigit = (char: string) => /^\p{Nd}$/u.test(char);

/**
 * The ASCII digit for `char`, a decimal digit in any script. Unicode keeps each script's digits in
 * runs of ten, zero first, with adjacent runs only ever whole, so the distance from the start of
 * the block of digits gives the value.
 */
function asciiDigit(char: string): string {
	let start = char.codePointAt(0)!;
	while (isDigit(String.fromCodePoint(start - 1))) start--;
	return String((char.codePointAt(0)! - start) % 10);
}

/** `char` as the field holds it, or `undefined` when the field doesn't take it. */
function codeCharacter(char: string, characters: OtpFieldCharacters): string | undefined {
	if (isDigit(char)) return asciiDigit(char);
	if (characters === 'alphanumeric' && /^[A-Za-z]$/.test(char)) return char;
	return undefined;
}

/** `text` with only the characters the field takes, digits in ASCII. */
const codeOf = (text: string, characters: OtpFieldCharacters) =>
	[...text].map((char) => codeCharacter(char, characters) ?? '').join('');

/**
 * What an edit leaves in the field: the input's `text` and `caret` after the edit, cleaned up,
 * and the caret in the cleaned text. Characters the field doesn't take are dropped. Text that
 * would overflow a full code is refused, as a native `maxlength` refuses it, and otherwise cut to
 * `length`, so a pasted code longer than the field fills it.
 */
export function editCode(
	previous: string,
	text: string,
	caret: number,
	characters: OtpFieldCharacters,
	length: number
): { value: string; caret: number } {
	const code = codeOf(text, characters);
	const before = codeOf(text.slice(0, caret), characters).length;
	if (code.length > length && previous.length >= length) {
		return { value: previous, caret: Math.min(before - (code.length - previous.length), length) };
	}
	return { value: code.slice(0, length), caret: Math.min(before, length) };
}

/**
 * The boxes to mark while the field has focus, first and last, for the input's selection from
 * `start` to `end`: the box a typed character lands in, or the last while the code is full, or
 * every box a selection covers.
 */
export function activeSlots(
	start: number,
	end: number,
	length: number
): { first: number; last: number } {
	if (end > start) return { first: start, last: Math.min(end, length) - 1 };
	const slot = Math.min(start, length - 1);
	return { first: slot, last: slot };
}

/**
 * The selection a click makes, from the box pressed to the box released, in a code of
 * `valueLength` characters: the characters of the boxes between, or for one box, the character it
 * holds, or the caret after the code for an empty box.
 */
export function clickSelection(
	from: number,
	to: number,
	valueLength: number
): { start: number; end: number } {
	const first = Math.min(from, to, valueLength);
	const last = Math.min(Math.max(from, to) + 1, valueLength);
	return { start: first, end: Math.max(first, last) };
}

/** The index of the box nearest `x` across, given each box's left and right edges. */
export function slotAt(x: number, slots: { left: number; right: number }[]): number {
	const distance = ({ left, right }: { left: number; right: number }) =>
		x < left ? left - x : x > right ? x - right : 0;
	return slots.reduce(
		(nearest, slot, index) => (distance(slot) < distance(slots[nearest]) ? index : nearest),
		0
	);
}
