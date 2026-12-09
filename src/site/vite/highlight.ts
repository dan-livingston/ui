import { create_highlight, load_default_languages, type HighlightConfig } from 'mdsvex/highlight';

type Context = Parameters<HighlightConfig['block']>[3];

let config: Promise<HighlightConfig> | undefined;

/**
 * `code` as the `<pre>` mdsvex renders for a fence in `lang`, with every language mdsvex loads, so
 * highlighted examples match the Markdown fences. Every brace is escaped, ready for `{@html}`.
 */
export async function highlight(code: string, lang: string): Promise<string> {
	config ??= load_default_languages().then((languages) => create_highlight({ languages }));
	const context: Context = {
		filename: undefined,
		unknown_language(name) {
			throw new Error(`No highlighter for the language "${name}"`);
		},
		warn(_code, message) {
			throw new Error(message);
		}
	};
	const block = (await config).block(code, lang, '', context);
	if (!block) throw new Error(`Couldn't highlight code in "${lang}"`);
	return `${block.before}<pre${block.attributes ?? ''}>${block.body}</pre>${block.after}`;
}
