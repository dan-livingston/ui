import { createRawSnippet } from 'svelte';

/** A snippet that renders `text` (HTML allowed) in a span. */
export const textSnippet = (text: string) =>
	createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));
