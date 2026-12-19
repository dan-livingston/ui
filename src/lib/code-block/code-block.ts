import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** Attributes CodeBlock sets on its element itself; consumers can't override them. */
type OwnedCodeBlockAttribute = `bind:${string}`;

interface CodeBlockOwnProps {
	/** The code, shown as plain text unless `children` renders it, and what the copy button copies. */
	code: string;
	/**
	 * Renders `code` in its place, such as highlighted markup: a `<pre>` holding the same text,
	 * which the block styles as its own.
	 */
	children?: Snippet;
	/** A heading above the code, such as its file name. */
	title?: string;
	/** Names the copy button, and shows as its tooltip. With none, there's no copy button. */
	copyLabel?: string;
	/** Announced, and shown beside the button, once the code is copied. */
	copiedMessage?: string;
	/** Announced, and shown beside the button, when the browser refuses to copy. */
	copyFailedMessage?: string;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the block's root `<div>`. */
export interface CodeBlockProps
	extends
		CodeBlockOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedCodeBlockAttribute | keyof CodeBlockOwnProps> {}
