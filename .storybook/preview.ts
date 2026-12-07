import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/sveltekit';

export default definePreview({
	addons: [addonA11y(), addonDocs()],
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
