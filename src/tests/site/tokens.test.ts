import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { docsTokens, parseTokens } from '../../site/vite/tokens.ts';
import { hot, loadVirtual } from '../fixtures/vite-plugin.ts';

const css = `
/* --ui-color-commented: red; */
:where(:root) {
	--ui-color-fg: light-dark(oklch(25% 0 0), oklch(93% 0 0));
	--ui-space-1: 0.25rem;
	--ui-radius-sm: 4px;
	--ui-shadow-popover: 0 4px
		12px;
	--ui-focus-ring-width: 2px;
	--other-prefix: 1px;
}`;

describe('parseTokens', () => {
	it('groups every --ui-* token by kind, in source order', () => {
		expect(parseTokens(css)).toEqual([
			{
				kind: 'color',
				tokens: [
					{
						name: '--ui-color-fg',
						value: 'light-dark(oklch(25% 0 0), oklch(93% 0 0))',
						light: 'oklch(25% 0 0)',
						dark: 'oklch(93% 0 0)'
					}
				]
			},
			{ kind: 'space', tokens: [{ name: '--ui-space-1', value: '0.25rem' }] },
			{ kind: 'radius', tokens: [{ name: '--ui-radius-sm', value: '4px' }] },
			{
				kind: 'other',
				tokens: [
					{ name: '--ui-shadow-popover', value: '0 4px 12px' },
					{ name: '--ui-focus-ring-width', value: '2px' }
				]
			}
		]);
	});

	it('leaves out kinds with no tokens', () => {
		expect(parseTokens(':root { --ui-space-1: 1px; }').map((group) => group.kind)).toEqual([
			'space'
		]);
	});

	it('splits light-dark() on its top-level comma only', () => {
		const [group] = parseTokens(
			':root { --ui-color-x: light-dark(color-mix(in oklch, red, blue), oklch(0% 0 0 / 0.5)); }'
		);
		expect(group.tokens[0]).toMatchObject({
			light: 'color-mix(in oklch, red, blue)',
			dark: 'oklch(0% 0 0 / 0.5)'
		});
	});
});

describe('virtual:docs/tokens', () => {
	it('serves the tokens of the library stylesheet', async () => {
		const groups = (await loadVirtual(docsTokens(), 'virtual:docs/tokens')) as {
			kind: string;
			tokens: { name: string }[];
		}[];
		expect(groups.map((group) => group.kind)).toEqual(['color', 'space', 'radius', 'other']);
		expect(groups[0].tokens.map((token) => token.name)).toContain('--ui-color-accent');
	});

	it('reloads when the stylesheet changes, and only then', () => {
		const file = path.resolve('src/lib/styles/tokens.css');
		expect(hot(docsTokens(), 'virtual:docs/tokens', file)).toBe(true);
		expect(hot(docsTokens(), 'virtual:docs/tokens', path.resolve('src/lib/index.ts'))).toBe(false);
	});
});
