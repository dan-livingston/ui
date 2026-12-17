import type { Component } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { expectNoViolations } from '../fixtures/axe.js';
import { emulateColorScheme, shownScheme } from '../fixtures/color-scheme.js';
import SitePage from '../fixtures/SitePage.svelte';

const pages = import.meta.glob<{ default: Component }>('/src/routes/**/+page.md');
// Demos are full-screen apps outside the docs' layout, so each renders by itself.
const demos = import.meta.glob<{ default: Component }>('/src/routes/**/demos/**/+page.svelte');

describe.each(['light', 'dark'] as const)('every route in a %s color scheme', (scheme) => {
	it('finds routes to check', () => {
		expect(Object.keys(pages).length).toBeGreaterThan(0);
	});

	it.each(Object.keys(pages))('%s renders with no accessibility violations', async (file) => {
		await emulateColorScheme(scheme);
		const { default: component } = await pages[file]();
		await render(SitePage, { page: component });
		// The site follows the OS, so this pass really checks the scheme it's named after.
		expect(shownScheme()).toBe(scheme);
		await expect.element(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
		await expectNoViolations();
	});

	it('finds demos to check', () => {
		expect(Object.keys(demos).length).toBeGreaterThan(0);
	});

	it.each(Object.keys(demos))('%s renders with no accessibility violations', async (file) => {
		await emulateColorScheme(scheme);
		const { default: component } = await demos[file]();
		await render(component);
		await expect.element(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
		await expectNoViolations();
	});
});
