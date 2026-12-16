import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/**
 * Attributes Avatar sets on its element itself; consumers can't override them. Its `name` is its
 * accessible name, and an image's children are presentational, so it owns `aria-label` and
 * `children`; `aria-hidden` follows `decorative`.
 */
type OwnedAvatarAttribute = 'children' | 'role' | 'aria-label' | 'aria-hidden' | `bind:${string}`;

interface AvatarOwnProps {
	/**
	 * The person or thing the avatar stands for. Names the avatar, and gives its initials. While it's
	 * empty, as before it loads, the avatar is hidden from assistive technology, unless
	 * `aria-labelledby` names it.
	 */
	name: string;
	/** The picture. While it loads, or if it fails to, the avatar shows the initials. */
	src?: string;
	/**
	 * Shown in place of a picture. Defaults to the first letter of the first and last words of
	 * `name`; set it where those don't suit, such as a name with a title.
	 */
	initials?: string;
	/**
	 * Hides the avatar from assistive technology, for one beside text that already gives the name,
	 * which a screen reader would otherwise read twice.
	 */
	decorative?: boolean;
	class?: ClassValue;
	ref?: HTMLSpanElement | null;
}

/** Every other attribute goes to the avatar element. */
export interface AvatarProps
	extends
		AvatarOwnProps,
		Omit<HTMLAttributes<HTMLSpanElement>, OwnedAvatarAttribute | keyof AvatarOwnProps> {}

const segmenter = new Intl.Segmenter();

/** The first letter or digit of `word`, a whole grapheme so accents and combining marks stay. */
function firstLetter(word: string): string | undefined {
	for (const { segment } of segmenter.segment(word)) {
		if (/^[\p{L}\p{N}]/u.test(segment)) return segment;
	}
	return undefined;
}

/**
 * The initials of `name`: the first letter of its first and last words, upper-cased, or of its
 * only word. Words with no letter or digit, such as a dash, are skipped.
 */
export function initialsOf(name: string): string {
	const letters = name
		.split(/\s+/u)
		.map(firstLetter)
		.filter((letter) => letter !== undefined);
	const picked = letters.length > 1 ? [letters[0], letters.at(-1)] : letters;
	// Not `toLocaleUpperCase()`: the server's locale and the browser's can differ, and the text with
	// them. A name whose language cases letters differently (Turkish i) takes `initials`.
	return picked.join('').toUpperCase();
}
