<!--
	A set of toggle buttons, one or several of which can be pressed. The APG has no toggle group
	pattern: each button follows the toggle button of the WAI-ARIA button pattern,
	https://www.w3.org/WAI/ARIA/apg/patterns/button/, and the group takes one tab stop, moving
	between its buttons with the arrow keys, as the toolbar pattern does:
	https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/

	The group carries the toolbar role, which tells screen readers that the arrow keys move between
	its buttons and which way they run. Being a toolbar itself, it doesn't nest in one.
	The arrows only move focus; Space and Enter press the focused button, as on any native button.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusForOrientedKey } from '../list-navigation/focus-for-key.js';
	import { toggledSelection, valuesIn } from '../list-navigation/list-navigation.js';
	import { tabStopIndex, type ToggleGroupItem, type ToggleGroupProps } from './toggle-group.js';

	let {
		label,
		items,
		value = $bindable(),
		multiple = false,
		orientation = 'horizontal',
		disabled = false,
		item: itemSnippet,
		onchange,
		class: className,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		...rest
	}: ToggleGroupProps = $props();

	let pressed = $derived(valuesIn(items, value ?? [], multiple));
	let lastFocused: string | undefined = $state();
	let tabStop = $derived(disabled ? -1 : tabStopIndex(items, pressed, lastFocused));

	function toggle(item: ToggleGroupItem) {
		const next = toggledSelection(items, pressed, item, multiple);
		value = next;
		onchange?.(next);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		focusForOrientedKey(event, ':scope > button', items, orientation);
	}
</script>

<div
	{...rest}
	bind:this={ref}
	class={['toggle-group', className]}
	role="toolbar"
	aria-label={label}
	aria-orientation={orientation}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
>
	{#each items as item, index (item.value)}
		<button
			type="button"
			class="item"
			aria-pressed={pressed.includes(item.value)}
			aria-label={itemSnippet ? item.label : undefined}
			tabindex={index === tabStop ? 0 : -1}
			disabled={disabled || item.disabled}
			onclick={() => toggle(item)}
			onfocus={() => (lastFocused = item.value)}
		>
			{#if itemSnippet}
				{@render itemSnippet(item)}
			{:else}
				{item.label}
			{/if}
		</button>
	{/each}
</div>

<style>
	:where(.toggle-group) {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		padding: var(--ui-space-1);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);

		&:where([aria-orientation='vertical']) {
			flex-direction: column;
		}
	}

	:where(.item) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-3);
		border: none;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;

		&:where(:hover:enabled) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where([aria-pressed='true']) {
			background: var(--ui-color-accent);
			color: var(--ui-color-bg);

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
</style>
