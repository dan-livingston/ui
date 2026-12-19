/// <reference types="mdsvex/globals" />

declare module 'virtual:docs/api' {
	const api: Record<string, import('./vite/api.ts').ApiModule>;
	export default api;
}

declare module 'virtual:docs/tokens' {
	const groups: import('./vite/tokens.ts').TokenGroup[];
	export default groups;
}

declare module '*?example' {
	export const component: import('svelte').Component;
	export const name: string;
	export const source: string;
	export const html: string;
	export const modules: import('./vite/examples.ts').HighlightedFile[];
}

declare module '*.md' {
	export const metadata: Record<string, unknown> | undefined;
	export const plugin_data: import('mdsvex').PluginData | undefined;
	const component: import('svelte').Component;
	export default component;
}
