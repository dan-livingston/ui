/** The color schemes the site's toggle offers, with the `color-scheme` each sets on `:root`. */
export const colorSchemes = { system: 'light dark', light: 'light', dark: 'dark' } as const;

export type ColorSchemeChoice = keyof typeof colorSchemes;

/** The `localStorage` key the choice is saved under. `app.html` reads it before the first paint. */
export const storageKey = 'color-scheme';

export function isChoice(value: unknown): value is ColorSchemeChoice {
	return typeof value === 'string' && Object.hasOwn(colorSchemes, value);
}

/** The saved choice, or `system` when there is none or storage isn't available. */
export function savedChoice(): ColorSchemeChoice {
	try {
		const saved = localStorage.getItem(storageKey);
		return isChoice(saved) ? saved : 'system';
	} catch {
		return 'system';
	}
}

/** Applies `choice` to `:root` and saves it. */
export function choose(choice: ColorSchemeChoice) {
	document.documentElement.style.colorScheme = colorSchemes[choice];
	try {
		if (choice === 'system') localStorage.removeItem(storageKey);
		else localStorage.setItem(storageKey, choice);
	} catch {
		// Storage can be off, as in some private modes; the choice then lasts for this page.
	}
}
