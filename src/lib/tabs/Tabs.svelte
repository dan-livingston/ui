<!--
	A tablist with one panel per tab, following the WAI-ARIA tabs pattern, with automatic or manual
	activation: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { selectedIndex } from '../list-navigation/list-navigation.js';
	import { indexForKey, type TabsItem, type TabsProps } from './tabs.js';

	let {
		label,
		tabs,
		value = $bindable(),
		orientation = 'horizontal',
		activation = 'automatic',
		tab: tabSnippet,
		panel,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		...rest
	}: TabsProps = $props();

	const id = $props.id();
	const tabId = (index: number) => `${id}-tab-${index}`;
	const panelId = (index: number) => `${id}-panel-${index}`;

	let selected = $derived(selectedIndex(tabs, value));
	// The tab stop follows focus inside the tablist, so Tab always leaves it, and returns to the
	// selected tab once focus leaves, so Tab back in lands there.
	let focused: number | undefined = $state();
	let tabStop = $derived(focused ?? selected);

	function select(tab: TabsItem) {
		if (tab.value === tabs[selected]?.value) return;
		value = tab.value;
		onchange?.(value);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		// Modified arrows belong to the browser and assistive technology, such as Alt+Left for back.
		if (event.altKey || event.ctrlKey || event.metaKey) return;

		const tablist = event.currentTarget;
		const tabElements = [...tablist.querySelectorAll<HTMLElement>(':scope > [role="tab"]')];
		const from = tabElements.indexOf(event.target as HTMLElement);
		if (from === -1) return;

		const direction = getComputedStyle(tablist).direction;
		const to = indexForKey(tabs, from, event.key, orientation, direction);
		if (to === undefined || to === -1) return;

		event.preventDefault();
		tabElements[to].focus();
		if (activation === 'automatic') select(tabs[to]);
	}
</script>

<div class={['tabs', { vertical: orientation === 'vertical' }, className]} {style}>
	<div
		{...rest}
		bind:this={ref}
		role="tablist"
		aria-label={label}
		aria-orientation={orientation}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
	>
		{#each tabs as tab, index (tab.value)}
			<button
				id={tabId(index)}
				type="button"
				role="tab"
				aria-selected={index === selected}
				aria-controls={panelId(index)}
				tabindex={index === tabStop ? 0 : -1}
				disabled={tab.disabled}
				onclick={() => select(tab)}
				onfocus={() => (focused = index)}
				onblur={(event) => {
					if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node | null))
						focused = undefined;
				}}
			>
				{#if tabSnippet}
					{@render tabSnippet(tab)}
				{:else}
					{tab.label}
				{/if}
			</button>
		{/each}
	</div>

	{#each tabs as tab, index (tab.value)}
		<!-- Focusable, so keyboard users reach a panel with no focusable content of its own. -->
		<div
			id={panelId(index)}
			role="tabpanel"
			aria-labelledby={tabId(index)}
			tabindex="0"
			hidden={index !== selected}
		>
			{@render panel(tab)}
		</div>
	{/each}
</div>

<style>
	:where(.tabs) {
		display: grid;
		align-content: start;
		color: var(--ui-color-fg);
		font: inherit;

		&:where(.vertical) {
			grid-template-columns: auto 1fr;
			align-items: start;
		}
	}

	:where([role='tablist']) {
		display: flex;
		border-block-end: var(--ui-border-width) solid var(--ui-color-border);

		&:where([aria-orientation='vertical']) {
			flex-direction: column;
			border-block-end: none;
			border-inline-end: var(--ui-border-width) solid var(--ui-color-border);
		}
	}

	:where([role='tab']) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: none;
		border-block-end: 2px solid transparent;
		background: transparent;
		color: var(--ui-color-fg-muted);
		font: inherit;
		text-align: start;
		cursor: pointer;

		&:where(:hover:enabled) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}

		&:where([aria-selected='true']) {
			border-color: var(--ui-color-accent);
			color: var(--ui-color-fg);

			@media (forced-colors: active) {
				background: SelectedItem;
				color: SelectedItemText;
			}
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where([aria-orientation='vertical'] > [role='tab']) {
		border-block-end: none;
		border-inline-end: 2px solid transparent;
	}

	:where([aria-orientation='vertical'] > [role='tab'][aria-selected='true']) {
		border-inline-end-color: var(--ui-color-accent);
	}

	:where([role='tabpanel']) {
		padding: var(--ui-space-4);

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}
	}
</style>
