import type { Component } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import api from 'virtual:docs/api';
import { name } from '../../../package.json';
import Landing from '../../routes/+page.md';
import Tabs from '../../routes/components/tabs/+page.md';
import { roomyTarget } from '../fixtures/add-to-body.js';
import Theming from '../../routes/theming/+page.md';
import SitePage from '../fixtures/SitePage.svelte';

async function setup(component: Component, width: number) {
	await page.viewport(width, 800);
	onTestFinished(() => page.viewport(414, 896));
	await render(SitePage, { target: roomyTarget(), props: { page: component } });
	return page.getByRole('navigation', { name: 'Documentation' });
}

describe('the site layout', () => {
	it('lists every page in the sidebar, by section', async () => {
		const nav = await setup(Theming, 1200);
		await expect.element(nav).toBeVisible();
		const guides = nav.getByRole('list', { name: 'Guides' }).getByRole('link');
		expect(guides.elements().map((link) => link.textContent)).toEqual([
			'Theming',
			'Browser support',
			'Tokens'
		]);
		await expect.element(nav.getByRole('link', { name: 'Tabs' })).toBeVisible();
	});

	it('collapses the sidebar into a disclosure on narrow screens', async () => {
		const nav = await setup(Theming, 400);
		const toggle = page.getByRole('button', { name: 'Menu' });
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect.element(nav).not.toBeInTheDocument();
		await userEvent.click(toggle);
		await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect.element(nav).toBeVisible();
	});

	it('keeps the sidebar open on wide screens, with no disclosure', async () => {
		const nav = await setup(Theming, 1200);
		await expect.element(nav).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Menu' })).not.toBeInTheDocument();
	});

	it('lists the page’s own headings and links to edit it', async () => {
		await setup(Theming, 1200);
		const contents = page.getByRole('navigation', { name: 'On this page' });
		await expect
			.element(contents.getByRole('link', { name: 'Dark mode' }))
			.toHaveAttribute('href', '#dark-mode');
		await expect
			.element(page.getByRole('link', { name: 'Edit this page on GitHub' }))
			.toHaveAttribute(
				'href',
				'https://github.com/dan-livingston/ui/edit/main/src/routes/theming/+page.md'
			);
		await expect
			.element(page.getByRole('link', { name: 'View source on GitHub' }))
			.not.toBeInTheDocument();
	});

	it('puts the page’s contents above it on narrow screens, behind a disclosure', async () => {
		await setup(Theming, 400);
		const contents = page.getByRole('navigation', { name: 'On this page' });
		await expect.element(contents).not.toBeInTheDocument();
		// The disclosure's summary, which comes before the wide screens' hidden contents label.
		await userEvent.click(page.getByText('On this page').first());
		await expect.element(contents.getByRole('link', { name: 'Dark mode' })).toBeVisible();
	});

	it('links a component’s page to its source', async () => {
		await setup(Tabs, 1200);
		await expect
			.element(page.getByRole('link', { name: 'View source on GitHub' }))
			.toHaveAttribute('href', 'https://github.com/dan-livingston/ui/tree/main/src/lib/tabs');
	});

	it('titles the document after the page, then the package name', async () => {
		await setup(Theming, 1200);
		await expect.poll(() => document.title).toBe(`Theming · ${name}`);
	});

	it('titles the landing page with the package name alone', async () => {
		await setup(Landing, 1200);
		await expect.poll(() => document.title).toBe(name);
	});
});

describe('the landing page', () => {
	it('renders its install command through the site’s code block, copying the package name', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await setup(Landing, 1200);
		const copy = page.getByRole('main').getByRole('button', { name: 'Copy code' });
		await userEvent.click(copy);
		expect(writeText).toHaveBeenCalledExactlyOnceWith(`pnpm add ${name}`);
		await expect.element(copy).toHaveAccessibleDescription('Copy code');
	});

	it('links a card to each component’s page, and to the guides', async () => {
		await setup(Landing, 1200);
		const main = page.getByRole('main');
		// Every component the library exports, so a new one with no card fails here.
		for (const [folder, reference] of Object.entries(api)) {
			for (const { name: component } of reference.components) {
				const card = main.getByRole('region', { name: component, exact: true });
				await expect
					.element(card.getByRole('link', { name: component, exact: true }))
					.toHaveAttribute('href', `/components/${folder}`);
				// Its live demo renders something a reader can use.
				expect(
					card
						.getByRole('button')
						.or(card.getByRole('combobox'))
						.or(card.getByRole('tab'))
						.elements().length
				).toBeGreaterThan(0);
			}
		}
		await expect
			.element(main.getByRole('link', { name: 'Getting started' }))
			.toHaveAttribute('href', '/getting-started');
		await expect
			.element(main.getByRole('link', { name: 'Theming' }))
			.toHaveAttribute('href', '/theming');
		await expect.element(main.getByRole('button', { name: 'Save' })).toBeVisible();
	});
});
