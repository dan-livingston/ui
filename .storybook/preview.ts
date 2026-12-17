import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/sveltekit';
import '../src/stories/icons.css';
import '../src/stories/themes.css';

const colorSchemes = { system: 'light dark', light: 'light', dark: 'dark' } as const;
type Scheme = keyof typeof colorSchemes;

export default definePreview({
	addons: [addonA11y(), addonDocs()],
	// Stories follow the OS color scheme, as an app that opts in to dark mode does. The `storybook-dark`
	// test project emulates a dark OS for stories tagged `dark`; the toolbar overrides it while viewing.
	globalTypes: {
		scheme: {
			description: 'Color scheme',
			toolbar: {
				title: 'Scheme',
				icon: 'mirror',
				items: [
					{ value: 'system', title: 'System' },
					{ value: 'light', title: 'Light' },
					{ value: 'dark', title: 'Dark' }
				],
				dynamicTitle: true
			}
		}
	},
	initialGlobals: { scheme: 'system' },
	beforeEach({ globals }) {
		const root = document.documentElement.style;
		root.colorScheme = colorSchemes[(globals.scheme as Scheme | undefined) ?? 'system'];
		// axe takes a transparent page for white, so paint the canvas color the scheme gives an app.
		root.background = 'Canvas';
	},
	parameters: {
		a11y: { test: 'error' },
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i
			}
		}
	}
});
