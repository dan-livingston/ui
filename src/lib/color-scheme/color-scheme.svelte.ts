/** The color schemes a person can choose, with the `color-scheme` each sets on `:root`. */
export const colorSchemes = { system: 'light dark', light: 'light', dark: 'dark' } as const;

export type ColorSchemeChoice = keyof typeof colorSchemes;

/** The `localStorage` key the choice is saved under, which `colorSchemeScript` reads too. */
export const colorSchemeStorageKey = 'color-scheme';

export function isColorSchemeChoice(value: unknown): value is ColorSchemeChoice {
	return typeof value === 'string' && Object.hasOwn(colorSchemes, value);
}

/** The saved choice, or `system` when there is none, or storage is off or missing, as on the server. */
export function savedColorScheme(): ColorSchemeChoice {
	try {
		const saved = localStorage.getItem(colorSchemeStorageKey);
		return isColorSchemeChoice(saved) ? saved : 'system';
	} catch {
		return 'system';
	}
}

/** Sets `choice`'s `color-scheme` on `:root` and saves it, or forgets the saved choice for `system`. */
export function applyColorScheme(choice: ColorSchemeChoice): void {
	document.documentElement.style.colorScheme = colorSchemes[choice];
	try {
		if (choice === 'system') localStorage.removeItem(colorSchemeStorageKey);
		else localStorage.setItem(colorSchemeStorageKey, choice);
	} catch {
		// Storage can be off, as in some private modes; the choice then lasts for this page.
	}
}

// Built from the same key and values as the functions above, so the two can't drift apart.
/**
 * JavaScript that sets the saved choice's `color-scheme` on `:root`. Run it in a `<script>` in the
 * page's `<head>`, so the saved scheme shows from the first paint rather than once the app loads.
 * With no saved choice it leaves `:root` alone.
 */
export const colorSchemeScript =
	`try{const s=${JSON.stringify(colorSchemes)},k=localStorage.getItem(${JSON.stringify(colorSchemeStorageKey)});` +
	`if(Object.hasOwn(s,k))document.documentElement.style.colorScheme=s[k]}catch{}`;

/** A color scheme choice that every part of an app reading it shares. */
export interface ColorScheme {
	/** The current choice. Setting it applies and saves it, as `applyColorScheme` does. */
	choice: ColorSchemeChoice;
	/**
	 * Reads the saved choice into `choice`, without applying it, which `colorSchemeScript` already
	 * has. Call it once mounted: the server can't know the choice, so it renders `system`.
	 */
	restore(): void;
}

/** Creates a reactive {@link ColorScheme}, starting at `system`, to pass to the controls that change it. */
export function createColorScheme(): ColorScheme {
	let choice: ColorSchemeChoice = $state('system');
	return {
		get choice() {
			return choice;
		},
		set choice(next) {
			choice = next;
			applyColorScheme(next);
		},
		restore() {
			choice = savedColorScheme();
		}
	};
}
