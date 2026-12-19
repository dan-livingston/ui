import type { CodeBlockProps } from '#lib';

/** The props that give a CodeBlock its copy button and messages. */
export const copyable = {
	copyLabel: 'Copy code',
	copiedMessage: 'Copied',
	copyFailedMessage: 'Copy failed'
} satisfies Partial<CodeBlockProps>;
