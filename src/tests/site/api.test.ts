import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';
import { docsApi, readApi, tokensUsed, type ApiModule } from '../../site/vite/api.ts';
import { hot, loadVirtual } from '../fixtures/vite-plugin.ts';

const index = path.resolve('src/lib/index.ts');
const api = readApi(index);

const component = (folder: string) => api[folder].components[0];
const prop = (folder: string, name: string) =>
	component(folder).props.find((candidate) => candidate.name === name);
const exported = (folder: string, name: string) =>
	api[folder].exports.find((candidate) => candidate.name === name);

describe('readApi', () => {
	it('reads every folder index.ts exports from', () => {
		expect(Object.keys(api).sort()).toEqual([
			'accordion',
			'alert',
			'alert-dialog',
			'avatar',
			'badge',
			'breadcrumb',
			'button',
			'calendar',
			'carousel',
			'checkbox',
			'code-block',
			'color-picker',
			'color-scheme',
			'combobox',
			'command',
			'context-menu',
			'date-picker',
			'date-range-picker',
			'dialog',
			'disclosure',
			'drawer',
			'feed',
			'field-group',
			'grid',
			'kbd',
			'listbox',
			'menu-button',
			'menubar',
			'meter',
			'nav-list',
			'navigation-menu',
			'number-field',
			'otp-field',
			'pagination',
			'password-field',
			'popover',
			'progress-bar',
			'radio-group',
			'range-calendar',
			'scroll-region',
			'search-field',
			'select',
			'separator',
			'sidebar',
			'slider',
			'spinner',
			'switch',
			'table',
			'tabs',
			'text-area',
			'text-field',
			'time-field',
			'toast',
			'toggle-group',
			'toolbar',
			'tooltip',
			'tree-view',
			'window-splitter',
			'wizard'
		]);
		expect(component('tabs')).toMatchObject({ name: 'Tabs', propsType: 'TabsProps' });
	});

	it('lists only the props a component declares itself, not inherited attributes', () => {
		const names = component('tabs').props.map((candidate) => candidate.name);
		expect(names).toContain('panel');
		expect(names).not.toContain('onkeydown');
		expect(names).not.toContain('title');
	});

	it('reads defaults from the component, bindable props and required ones', () => {
		expect(prop('tabs', 'orientation')).toMatchObject({ default: "'horizontal'", required: false });
		expect(prop('tabs', 'value')).toMatchObject({ bindable: true, default: undefined });
		expect(prop('tabs', 'tabs')).toMatchObject({ required: true, bindable: false });
		expect(prop('combobox', 'filter')?.default).toBe('labelContains');
	});

	it('keeps each prop’s doc comment', () => {
		expect(prop('combobox', 'options')?.doc).toBe('Option values must be unique.');
		expect(prop('combobox', 'name')?.doc).toBeUndefined();
	});

	it('gives snippet and callback props their full signatures', () => {
		expect(prop('tabs', 'panel')?.type).toBe('Snippet<[TabsItem]>');
		expect(prop('tabs', 'onchange')?.type).toBe('(value: string) => void');
		expect(prop('combobox', 'filter')?.type).toBe(
			'(option: ComboboxOption, query: string) => boolean'
		);
		expect(prop('button', 'children')?.type).toBe('Snippet');
	});

	it('names the element that takes other attributes, and the ones it leaves out', () => {
		expect(component('combobox').inherited).toEqual({
			element: 'input',
			except: [
				'aria-activedescendant',
				'aria-autocomplete',
				'aria-controls',
				'aria-expanded',
				'aria-invalid',
				'aria-required',
				'autocomplete',
				'role',
				'type'
			]
		});
		expect(component('tabs').inherited?.element).toBe('div');
		expect(component('menubar').inherited).toEqual({
			element: 'div',
			except: ['aria-label', 'role']
		});
		expect(component('breadcrumb').inherited).toEqual({ element: 'nav', except: ['aria-label'] });
		expect(component('tooltip').inherited?.except).toContain('tabindex');
	});

	it('documents the other exports with their signatures and comments', () => {
		expect(exported('combobox', 'labelContains')?.signature).toBe(
			'function labelContains(option: ComboboxOption, query: string): boolean;'
		);
		expect(exported('tooltip', 'TooltipSide')?.signature).toBe(
			"type TooltipSide = 'top' | 'bottom' | 'start' | 'end';"
		);
		expect(exported('tabs', 'TabsItem')?.signature).toMatch(/^interface TabsItem \{/);
		expect(exported('select', 'SelectOption')?.signature).toBe(
			'interface SelectOption {\n    disabled?: boolean;\n    value: string;\n    label: string;\n}'
		);
		expect(exported('tabs', 'TabsActivation')?.doc).toMatch(/^`automatic` selects/);
	});

	it('lists a props interface as the component’s props, not as another export', () => {
		expect(exported('tabs', 'TabsProps')).toBeUndefined();
	});
});

describe('tokensUsed', () => {
	it('collects the tokens a file reads, and those of the library files it imports or re-exports', () => {
		const lib = mkdtempSync(path.join(tmpdir(), 'lib-'));
		onTestFinished(() => rmSync(lib, { recursive: true }));
		mkdirSync(path.join(lib, 'popup'));
		writeFileSync(
			path.join(lib, 'Thing.svelte'),
			`<script>import { x } from './popup/popup.js'; import 'svelte';</script>
<style>a { color: var(--ui-color-fg); }</style>`
		);
		writeFileSync(
			path.join(lib, 'popup/popup.ts'),
			"import './popup.css';\nexport { y } from './placement.ts';"
		);
		writeFileSync(path.join(lib, 'popup/placement.ts'), "const y = 'var(--ui-radius-md)';");
		writeFileSync(path.join(lib, 'popup/popup.css'), 'b { margin: var(--ui-space-1); }');
		expect(tokensUsed(path.join(lib, 'Thing.svelte'), lib)).toEqual([
			'--ui-color-fg',
			'--ui-radius-md',
			'--ui-space-1'
		]);
	});

	it('lists a component’s tokens', () => {
		expect(component('combobox').tokens).toContain('--ui-color-danger');
		expect(component('separator').tokens).not.toContain('--ui-color-danger');
	});
});

describe('virtual:docs/api', () => {
	it('serves the API of src/lib/index.ts', async () => {
		const served = (await loadVirtual(docsApi(index), 'virtual:docs/api')) as Record<
			string,
			ApiModule
		>;
		expect(served).toEqual(JSON.parse(JSON.stringify(api)));
	});

	it('reloads when a library module, component or stylesheet changes, and only then', () => {
		const plugin = docsApi(index);
		expect(hot(plugin, 'virtual:docs/api', path.resolve('src/lib/tabs/tabs.ts'))).toBe(true);
		expect(hot(plugin, 'virtual:docs/api', path.resolve('src/lib/tabs/Tabs.svelte'))).toBe(true);
		expect(hot(plugin, 'virtual:docs/api', path.resolve('src/lib/popup/popup.css'))).toBe(true);
		expect(hot(plugin, 'virtual:docs/api', path.resolve('src/site/Api.svelte'))).toBe(false);
	});
});
