import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import appHtml from '../../app.html?raw';
// The site's stylesheet follows the OS on :root until a choice overrides it.
import '../../site/site.css';
import ThemeToggle from '../../site/ThemeToggle.svelte';
import { resolvedColor } from '../fixtures/system-colors.js';

const root = document.documentElement;

/** The scheme the page shows: which half of a `light-dark()` color it resolves to. */
const shownScheme = () =>
	resolvedColor('light-dark(rgb(255, 255, 255), rgb(0, 0, 0))') === 'rgb(0, 0, 0)'
		? 'dark'
		: 'light';

/** Emulates a dark OS until the test finishes, waiting until the page sees it. */
async function darkSystem() {
	await commands.emulateColorScheme('dark');
	onTestFinished(() => commands.emulateColorScheme('light'));
	await expect.poll(() => matchMedia('(prefers-color-scheme: dark)').matches).toBe(true);
}

afterEach(() => {
	localStorage.clear();
	root.style.colorScheme = '';
});

/** Runs the inline script `app.html` applies the saved scheme with, before the first paint. */
function runAppHtmlScript() {
	const script = /<script>([\s\S]*?)<\/script>/.exec(appHtml)?.[1];
	if (!script) throw new Error('app.html has no inline script');
	const element = document.createElement('script');
	element.textContent = script;
	// An inline script runs as soon as it's added.
	document.head.append(element);
	element.remove();
}

describe('ThemeToggle', () => {
	it('sets color-scheme on :root and saves the choice', async () => {
		await render(ThemeToggle);
		const select = page.getByRole('combobox', { name: 'Theme' });

		await userEvent.selectOptions(select, 'Dark');
		expect(root.style.colorScheme).toBe('dark');
		expect(shownScheme()).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBe('dark');

		await userEvent.selectOptions(select, 'Light');
		expect(root.style.colorScheme).toBe('light');
		expect(shownScheme()).toBe('light');
		expect(localStorage.getItem('color-scheme')).toBe('light');
	});

	it('follows the system with light dark, and forgets the saved choice', async () => {
		localStorage.setItem('color-scheme', 'light');
		await darkSystem();
		await render(ThemeToggle);
		await userEvent.selectOptions(page.getByRole('combobox', { name: 'Theme' }), 'System');
		expect(root.style.colorScheme).toBe('light dark');
		expect(shownScheme()).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBeNull();
	});

	it('shows the saved choice once mounted', async () => {
		localStorage.setItem('color-scheme', 'light');
		await render(ThemeToggle);
		await expect.element(page.getByRole('combobox', { name: 'Theme' })).toHaveValue('light');
	});

	it('shows System for a saved value it doesn’t know', async () => {
		localStorage.setItem('color-scheme', 'sepia');
		await render(ThemeToggle);
		await expect.element(page.getByRole('combobox', { name: 'Theme' })).toHaveValue('system');
	});
});

describe('the script in app.html', () => {
	it('applies a saved light or dark choice to :root', () => {
		localStorage.setItem('color-scheme', 'dark');
		runAppHtmlScript();
		expect(root.style.colorScheme).toBe('dark');
		expect(shownScheme()).toBe('dark');

		localStorage.setItem('color-scheme', 'light');
		runAppHtmlScript();
		expect(root.style.colorScheme).toBe('light');
		expect(shownScheme()).toBe('light');
	});

	it('leaves :root alone with no saved choice or an unknown one, so the site follows the system', async () => {
		await darkSystem();
		runAppHtmlScript();
		expect(root.style.colorScheme).toBe('');
		expect(shownScheme()).toBe('dark');
		localStorage.setItem('color-scheme', 'url(x)');
		runAppHtmlScript();
		expect(root.style.colorScheme).toBe('');
		expect(shownScheme()).toBe('dark');
	});
});
