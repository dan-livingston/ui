<!--
	A stack of headers that each show and hide a panel, following the WAI-ARIA accordion pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusForKey } from '../list-navigation/focus-for-key.js';
	import { valuesIn } from '../list-navigation/list-navigation.js';
	import {
		indexForKey,
		isLocked,
		toggled,
		type AccordionItem,
		type AccordionProps
	} from './accordion.js';

	let {
		items,
		value = $bindable([]),
		multiple = false,
		collapsible = true,
		headingLevel = 3,
		regions = true,
		header,
		panel,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		...rest
	}: AccordionProps = $props();

	const id = $props.id();
	const headerId = (index: number) => `${id}-header-${index}`;
	const panelId = (index: number) => `${id}-panel-${index}`;

	let expanded = $derived(valuesIn(items, value, multiple));

	function toggle(item: AccordionItem) {
		const next = toggled(items, expanded, item, multiple, collapsible);
		if (next === undefined) return;
		value = next;
		onchange?.(next);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		focusForKey(event, ':scope > .item > .heading > .trigger', (from, key) =>
			indexForKey(items, from, key)
		);
	}
</script>

<div
	{...rest}
	bind:this={ref}
	class={['accordion', className]}
	{style}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
>
	{#each items as item, index (item.value)}
		{@const isExpanded = expanded.includes(item.value)}
		<div class="item">
			<svelte:element this={`h${headingLevel}`} class="heading">
				<button
					id={headerId(index)}
					class="trigger"
					type="button"
					aria-expanded={isExpanded}
					aria-controls={panelId(index)}
					aria-disabled={isLocked(item, expanded, multiple, collapsible) ? 'true' : undefined}
					disabled={item.disabled}
					onclick={() => toggle(item)}
				>
					<span class="label">
						{#if header}
							{@render header(item)}
						{:else}
							{item.label}
						{/if}
					</span>
					<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
						<path d="M4 6l4 4 4-4" />
					</svg>
				</button>
			</svelte:element>
			<div
				id={panelId(index)}
				class="panel"
				role={regions ? 'region' : undefined}
				aria-labelledby={regions ? headerId(index) : undefined}
				hidden={!isExpanded}
			>
				{@render panel(item)}
			</div>
		</div>
	{/each}
</div>

<style>
	:where(.accordion) {
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.item) {
		border-block-end: var(--ui-border-width) solid var(--ui-color-border);
	}

	:where(.heading) {
		margin: 0;
		font: inherit;
	}

	:where(.trigger) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2);
		inline-size: 100%;
		padding-block: var(--ui-space-3);
		padding-inline: var(--ui-space-3);
		border: none;
		border-radius: var(--ui-radius-md);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;

		&:where(:hover:enabled:not([aria-disabled='true'])) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}

		&:where([aria-disabled='true']) {
			cursor: default;
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.chevron) {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;

		@media (prefers-reduced-motion: no-preference) {
			transition: rotate 150ms ease-out;
		}
	}

	:where([aria-expanded='true'] > .chevron) {
		rotate: 180deg;
	}

	:where(.panel) {
		padding-block-end: var(--ui-space-3);
		padding-inline: var(--ui-space-3);
	}
</style>
