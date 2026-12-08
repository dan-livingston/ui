import type { Component } from 'svelte';
import { defineBrowserCommand } from '@vitest/browser-playwright';

type Props = Record<string, unknown>;

/**
 * Renders the component at `modulePath` (a URL path from the project root) with `svelte/server`
 * in Node and returns its body HTML, for a browser test to hydrate. `props` must be serializable.
 */
export const renderOnServer = defineBrowserCommand<[string, Props?]>(
	async ({ project }, modulePath, props = {}) => {
		const vite = project.vite;
		// Both through Vite's SSR pipeline, so the component and `render` share one Svelte runtime.
		const { render } = (await vite.ssrLoadModule(
			'svelte/server'
		)) as typeof import('svelte/server');
		const { default: component } = (await vite.ssrLoadModule(modulePath)) as {
			default: Component<Props>;
		};
		return render(component, { props }).body;
	}
);

declare module 'vitest/browser' {
	interface BrowserCommands {
		renderOnServer: (modulePath: string, props?: Props) => Promise<string>;
	}
}
