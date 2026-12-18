import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import {
	applyColorScheme,
	colorSchemes,
	colorSchemeScript,
	createColorScheme,
	savedColorScheme
} from '#lib';
import { emulateColorScheme, resetColorScheme, shownScheme } from '../fixtures/color-scheme.js';

const root = document.documentElement;

afterEach(() => {
	// Before the reset, which would hit storage still turned off: afterEach runs ahead of onTestFinished.
	vi.restoreAllMocks();
	resetColorScheme();
});

/** Makes every `localStorage` call throw until the test ends, as when storage is off. */
function turnOffStorage() {
	const off = () => {
		throw new DOMException('The operation is insecure.', 'SecurityError');
	};
	for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
		vi.spyOn(Storage.prototype, method).mockImplementation(off);
	}
}

/** Runs `colorSchemeScript` as the page's head would, in an inline script. */
function runScript() {
	const element = document.createElement('script');
	element.textContent = colorSchemeScript;
	// An inline script runs as soon as it's added.
	document.head.append(element);
	element.remove();
}

describe('applyColorScheme', () => {
	it('sets a light or dark choice on :root and saves it', () => {
		applyColorScheme('dark');
		expect(root.style.colorScheme).toBe('dark');
		expect(shownScheme()).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBe('dark');

		applyColorScheme('light');
		expect(root.style.colorScheme).toBe('light');
		expect(shownScheme()).toBe('light');
		expect(localStorage.getItem('color-scheme')).toBe('light');
	});

	it('follows the system for system, and forgets the saved choice', async () => {
		localStorage.setItem('color-scheme', 'light');
		await emulateColorScheme('dark');
		applyColorScheme('system');
		expect(root.style.colorScheme).toBe('light dark');
		expect(shownScheme()).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBeNull();
	});

	it('still applies the choice with storage off', () => {
		turnOffStorage();
		applyColorScheme('dark');
		expect(shownScheme()).toBe('dark');
	});
});

describe('savedColorScheme', () => {
	it('reads the saved choice', () => {
		applyColorScheme('dark');
		expect(savedColorScheme()).toBe('dark');
	});

	it('falls back to system with no saved choice, an unknown one, or storage off', () => {
		expect(savedColorScheme()).toBe('system');
		localStorage.setItem('color-scheme', 'sepia');
		expect(savedColorScheme()).toBe('system');
		// A key `in` every object, which a plain lookup would take for a choice.
		localStorage.setItem('color-scheme', 'toString');
		expect(savedColorScheme()).toBe('system');
		localStorage.setItem('color-scheme', 'dark');
		turnOffStorage();
		expect(savedColorScheme()).toBe('system');
	});
});

describe('colorSchemeScript', () => {
	it.each(['light', 'dark'] as const)('applies a saved %s choice to :root', (choice) => {
		applyColorScheme(choice);
		root.style.colorScheme = '';
		runScript();
		expect(root.style.colorScheme).toBe(colorSchemes[choice]);
		expect(shownScheme()).toBe(choice);
	});

	it('leaves :root alone with no saved choice, an unknown one, or storage off', () => {
		for (const saved of [undefined, 'url(x)', 'toString']) {
			if (saved) localStorage.setItem('color-scheme', saved);
			runScript();
			expect(root.style.colorScheme).toBe('');
		}
		localStorage.setItem('color-scheme', 'light');
		turnOffStorage();
		runScript();
		expect(root.style.colorScheme).toBe('');
	});
});

describe('createColorScheme', () => {
	it('starts at system and leaves :root alone until a choice is made', () => {
		applyColorScheme('dark');
		root.style.colorScheme = '';
		const scheme = createColorScheme();
		expect(scheme.choice).toBe('system');
		expect(root.style.colorScheme).toBe('');
	});

	it('restores the saved choice without applying it again', () => {
		const scheme = createColorScheme();
		localStorage.setItem('color-scheme', 'dark');
		scheme.restore();
		expect(scheme.choice).toBe('dark');
		expect(root.style.colorScheme).toBe('');
	});

	it('applies and saves a choice, and tells everything reading it', () => {
		const scheme = createColorScheme();
		const seen: string[] = [];
		const stop = $effect.root(() => {
			$effect(() => {
				seen.push(scheme.choice);
			});
		});
		onTestFinished(stop);
		flushSync();

		scheme.choice = 'dark';
		flushSync();
		expect(root.style.colorScheme).toBe('dark');
		expect(localStorage.getItem('color-scheme')).toBe('dark');

		localStorage.setItem('color-scheme', 'light');
		scheme.restore();
		flushSync();
		expect(seen).toEqual(['system', 'dark', 'light']);
	});
});
