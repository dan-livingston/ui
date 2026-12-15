<!--
	A command palette: a text input that filters a list of actions as the user types, and runs the
	one they pick. The APG has no pattern for one: it follows the combobox pattern with list
	autocomplete, with its listbox always shown below the input rather than popping up:
	https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

	Focus stays in the input, and the active item is announced through aria-activedescendant. The
	first item that matches is active as soon as the user types, so Enter runs the best match.
	Escape empties the input, and in an empty one it's left alone, so a dialog around the palette
	still closes on it.
-->
<script lang="ts">
	import '../popup/surface.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { nextEnabledIndex, selectedIndex } from '../list-navigation/list-navigation.js';
	import { scrollIntoViewWhen } from '../list-navigation/scroll-into-view.js';
	import {
		labelOrKeywordContains,
		visibleSections,
		type CommandItem,
		type CommandProps,
		type CommandSection
	} from './command.js';

	let {
		label,
		items,
		query = $bindable(''),
		placeholder,
		filter = labelOrKeywordContains,
		item: itemSnippet,
		empty,
		onselect,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		oninput: consumerOninput,
		onkeydown: consumerOnkeydown,
		...rest
	}: CommandProps = $props();

	const id = $props.id();
	const listboxId = `${id}-listbox`;
	const itemId = (index: number) => `${id}-item-${index}`;
	const headingId = (key: number) => `${id}-heading-${key}`;

	let inputId = $derived(idProp ?? `${id}-input`);
	let sections = $derived(visibleSections(items, query, filter));
	let visibleItems = $derived(sections.flatMap((section) => section.items));
	let activeValue = $state<string>();
	let activeIndex = $derived(selectedIndex(visibleItems, activeValue));
	let activeItem = $derived(visibleItems[activeIndex] as CommandItem | undefined);
	// Only the keyboard and typing scroll the active item into view: a hover is already in view, and
	// the first render mustn't scroll the page to the palette.
	let scrollToActive = $state(false);

	function run(item: CommandItem) {
		if (!item.disabled) onselect?.(item);
	}

	function oninput(event: ElementEvent<Event, HTMLInputElement>) {
		query = event.currentTarget.value;
		activeValue = undefined;
		scrollToActive = true;
	}

	function move(step: 1 | -1) {
		const next = nextEnabledIndex(visibleItems, activeIndex, step);
		if (next === -1) return;
		activeValue = visibleItems[next].value;
		scrollToActive = true;
	}

	function hover(item: CommandItem) {
		if (item.disabled) return;
		activeValue = item.value;
		scrollToActive = false;
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLInputElement>) {
		// During an input method's composition, these keys belong to the composition.
		if (event.isComposing) return;
		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				move(1);
				break;
			case 'ArrowUp':
				event.preventDefault();
				move(-1);
				break;
			case 'Enter':
				// The palette runs commands; a form around it shouldn't submit on the key that runs one.
				event.preventDefault();
				if (activeItem) run(activeItem);
				break;
			case 'Escape':
				if (query !== '') {
					event.preventDefault();
					query = '';
					activeValue = undefined;
					scrollToActive = true;
				}
				break;
		}
	}
</script>

{#snippet options(section: CommandSection)}
	{#each section.items as item, offset (item.value)}
		{@const index = section.start + offset}
		<!-- Items never take focus; the input handles their keyboard interaction via aria-activedescendant. -->
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<li
			id={itemId(index)}
			role="option"
			data-ui-option
			aria-selected={index === activeIndex}
			aria-disabled={item.disabled}
			data-ui-highlighted={index === activeIndex ? '' : undefined}
			onclick={() => run(item)}
			onpointermove={() => hover(item)}
			{@attach scrollIntoViewWhen(scrollToActive && index === activeIndex)}
		>
			{#if itemSnippet}
				{@render itemSnippet(item)}
			{:else}
				{item.label}
			{/if}
		</li>
	{/each}
{/snippet}

<div class={['command', className]} {style}>
	<label for={inputId}>{label}</label>

	<input
		{...rest}
		bind:this={ref}
		id={inputId}
		type="text"
		role="combobox"
		autocomplete="off"
		aria-autocomplete="list"
		aria-expanded={visibleItems.length > 0}
		aria-controls={listboxId}
		aria-activedescendant={activeItem ? itemId(activeIndex) : undefined}
		{placeholder}
		name={undefined}
		form={undefined}
		disabled={undefined}
		value={query}
		oninput={composed(consumerOninput, oninput)}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
	/>

	<!-- Preventing mousedown keeps focus in the input, so clicking an item doesn't blur it first. -->
	<ul
		id={listboxId}
		role="listbox"
		aria-label={label}
		hidden={visibleItems.length === 0}
		onmousedown={(event) => event.preventDefault()}
	>
		{#each sections as section (section.key)}
			{#if section.group}
				<li role="presentation">
					<!-- Hidden because the group's name already carries it; a screen reader would read it twice. -->
					<span id={headingId(section.key)} class="heading" aria-hidden="true">
						{section.group.label}
					</span>
					<ul role="group" aria-labelledby={headingId(section.key)}>
						{@render options(section)}
					</ul>
				</li>
			{:else}
				{@render options(section)}
			{/if}
		{/each}
	</ul>

	{#if empty}
		<!-- The live region stays mounted so screen readers announce the message when it appears inside. -->
		<div role="status">
			{#if visibleItems.length === 0}
				<div class="empty">{@render empty(query)}</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	:where(.command) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(input) {
		box-sizing: border-box;
		inline-size: 100%;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}
	}

	:where(ul) {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where([role='listbox']) {
		box-sizing: border-box;
		max-block-size: var(--command-max-block-size, var(--ui-listbox-max-block-size));
		overflow: auto;
		padding: var(--ui-space-1);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
	}

	:where(.heading) {
		display: block;
		padding-block: var(--ui-space-2) var(--ui-space-1);
		padding-inline: var(--ui-space-2);
		color: var(--ui-color-fg-muted);
	}

	:where(.empty) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
	}
</style>
