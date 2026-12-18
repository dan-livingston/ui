import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
// The site's stylesheet follows the OS on :root until a choice overrides it.
import '../../site/site.css';
import ThemeToggle from '../../site/ThemeToggle.svelte';
import { addToBody } from '../fixtures/add-to-body.js';
import { emulateColorScheme, resetColorScheme, shownScheme } from '../fixtures/color-scheme.js';
import { pickOption } from '../fixtures/pick-option.js';
import { resolvedColor, resolvedLength } from '../fixtures/system-colors.js';

const root = document.documentElement;

afterEach(resetColorScheme);

const toggle = () => page.getByRole('combobox', { name: 'Theme' });

const pick = (label: string) => pickOption(toggle(), label);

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
		await emulateColorScheme('dark');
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
		await render(ThemeToggle, { target: addToBody('<header class="site-header"></header>') });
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
