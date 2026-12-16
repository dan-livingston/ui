import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { compile_async } from 'mdsvex';
import { describe, expect, it } from 'vitest';
import { markdownLinks, markdownPlugins } from '../../site/vite/markdown.ts';

const filename = path.resolve('src/routes/(docs)/theming/+page.md');

const compilePage = (source: string, command: 'build' | 'serve') =>
	compile_async(source, {
		filename,
		heading_ids: true,
		plugins: markdownPlugins(command),
		read: (file) => readFile(file, 'utf8')
	});

describe('markdownLinks', () => {
	it('links a page to another page’s route through resolve(), which adds the base path', async () => {
		// The routes directory is relative to the project root, so the filename is too, as Vite gives it.
		const { code } = await compile_async('[API](../components/tabs/+page.md#api)', {
			filename: 'src/routes/(docs)/theming/+page.md',
			links: markdownLinks
		});
		const base = /import \{ resolve as (\w+) \} from '\$app\/paths';/.exec(code)?.[1];
		expect(base).toBeDefined();
		expect(code).toContain(`href={${base}('/components/tabs#api')}`);
	});
});

describe('markdownPlugins', () => {
	it('fails a build on a link to a page or heading that doesn’t exist', async () => {
		await expect(compilePage('[API](../components/tabs/+page.md#nope)', 'build')).rejects.toThrow(
			/goes nowhere/
		);
		await expect(compilePage('[API](../nowhere/+page.md)', 'build')).rejects.toThrow(
			/goes nowhere/
		);
	});

	it('builds a page whose links all go somewhere', async () => {
		const { warnings } = await compilePage('[API](../components/tabs/+page.md#api)', 'build');
		expect(warnings).toBeUndefined();
	});

	it('only warns in the dev server', async () => {
		const { warnings } = await compilePage('[API](../components/tabs/+page.md#nope)', 'serve');
		expect(warnings?.map((warning) => warning.code)).toContain('missing_anchor');
	});

	it('gives each page the URL that edits it on GitHub', async () => {
		const { data } = await compilePage('# Theming', 'build');
		expect(data?.page?.edit_url).toBe(
			'https://github.com/dan-livingston/ui/edit/main/src/routes/(docs)/theming/+page.md'
		);
	});
});
