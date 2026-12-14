import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import appHtml from '../../app.html?raw';
// The site's stylesheet follows the OS on :root until a choice overrides it.
import '../../site/site.css';
import ThemeToggle from '../../site/ThemeToggle.svelte';
import { pickOption } from '../fixtures/pick-option.js';
import { resolvedColor, resolvedLength } from '../fixtures/system-colors.js';

const root = document.documentElement;

/** The scheme the page shows: which half of a `light-dark()` color it resolves to. */
const shownScheme = () =>
	resolvedColor('light-dark(rgb(255, 255, 255), rgb(0, 0, 0))') === 'rgb(0, 0, 0)'
		? 'dark'
		: 'light';

/** Emulates a dark OS until the test finishes, waiting until the page sees it. */
async function darkSystem() {
	await commands.emulateMedia({ colorScheme: 'dark' });
	onTestFinished(() => commands.emulateMedia({ colorScheme: 'light' }));
	await expect.poll(() => matchMedia('(prefers-color-scheme: dark)').matches).toBe(true);
}

afterEach(() => {
	localStorage.clear();
	root.style.colorScheme = '';
});

const toggle = () => page.getByRole('combobox', { name: 'Theme' });

const pick = (label: string) => pickOption(toggle(), label);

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

		await pick('Dark');
		await expect.element(toggle()).toHaveTextContent('Dark');
		expect(root.style.colorScheme).toBe('dark');
		expect(shownScheme()).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBe('dark');

		await pick('Light');
		await expect.element(toggle()).toHaveTextContent('Light');
		expect(root.style.colorScheme).toBe('light');
		expect(shownScheme()).toBe('light');
		expect(localStorage.getItem('color-scheme')).toBe('light');
	});

	it('follows the system with light dark, and forgets the saved choice', async () => {
		localStorage.setItem('color-scheme', 'light');
		await darkSystem();
		await render(ThemeToggle);
		await pick('System');
		expect(root.style.colorScheme).toBe('light dark');
		expect(shownScheme()).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBeNull();
	});

	it('shows the saved choice once mounted', async () => {
		localStorage.setItem('color-scheme', 'light');
		await render(ThemeToggle);
		await expect.element(toggle()).toHaveTextContent('Light');
	});

	it('shows System for a saved value it doesn’t know', async () => {
		localStorage.setItem('color-scheme', 'sepia');
		await render(ThemeToggle);
		await expect.element(toggle()).toHaveTextContent('System');
	});

	it('sets its muted label beside the button, on one line, taking only the room they need', async () => {
		await render(ThemeToggle);
		const labelElement = page.getByText('Theme', { exact: true }).element();
		const label = labelElement.getBoundingClientRect();
		const button = toggle().element().getBoundingClientRect();
		const root = toggle().element().closest('.theme-toggle')!.getBoundingClientRect();

		expect(button.left - label.right).toBeCloseTo(resolvedLength('var(--ui-space-2)'), 0);
		// A label stretched to the row's height would center its box but not its text.
		expect(label.height).toBeLessThan(button.height);
		const centerOffset = label.top + label.height / 2 - (button.top + button.height / 2);
		expect(Math.abs(centerOffset)).toBeLessThan(2);
		expect(root.width).toBeLessThan(resolvedLength('var(--ui-field-min-inline-size)'));
		expect(getComputedStyle(labelElement).color).toBe(resolvedColor('var(--ui-color-fg-muted)'));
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
