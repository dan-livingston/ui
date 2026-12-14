import axe from 'axe-core';
import type { Component } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SitePage from '../fixtures/SitePage.svelte';
import { resolvedColor } from '../fixtures/system-colors.js';

const pages = import.meta.glob<{ default: Component }>('/src/routes/**/+page.md');

afterEach(() => commands.emulateMedia({ colorScheme: 'light' }));

describe.each(['light', 'dark'] as const)('every route in a %s color scheme', (scheme) => {
	it('finds routes to check', () => {
		expect(Object.keys(pages).length).toBeGreaterThan(0);
	});

	it.each(Object.keys(pages))('%s renders with no accessibility violations', async (file) => {
		await commands.emulateMedia({ colorScheme: scheme });
		await expect.poll(() => matchMedia(`(prefers-color-scheme: ${scheme})`).matches).toBe(true);
		const { default: component } = await pages[file]();
		await render(SitePage, { page: component });
		// The site follows the OS, so this pass really checks the scheme it's named after.
		const shown = resolvedColor('light-dark(rgb(255, 255, 255), rgb(0, 0, 0))');
		expect(shown).toBe(scheme === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)');
		await expect.element(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
		const { violations } = await axe.run(document.body);
		expect(
			violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))
		).toEqual([]);
	});
});
