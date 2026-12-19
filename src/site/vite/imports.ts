// Each static import's or re-export's specifier: `import x from '…'`, `import '…'`,
// `export { x } from '…'`. A regex over the raw source, so a `from '…'` in a comment counts too.
const specifiers = /\b(?:from|import)\s*(['"])(.+?)\1/g;

/** The specifier of each static import and re-export in `code`, in order. */
export const importSpecifiers = (code: string): string[] =>
	[...code.matchAll(specifiers)].map((match) => match[2]);
