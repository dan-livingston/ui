<!--
	A button that opens a listbox of options to pick one from, following the WAI-ARIA
	"select-only combobox" pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/

	Where the pattern's keyboard table and its example script differ, it follows the script, as a
	native select does: Up Arrow opens on the selected option rather than the first, and Tab or
	focus leaving an open list picks the highlighted option. Focus leaving picks it only when the
	keys or opening put it there, so a pointer crossing the list on its way out changes nothing.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../popup/surface.css';
	import '../forms/field.css';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import HiddenConstraint from '../forms/HiddenConstraint.svelte';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { selectedIndex } from '../list-navigation/list-navigation.js';
	import { listboxIndex } from '../list-navigation/listbox-index.js';
	import { pointerMoved } from '../list-navigation/pointer-moved.js';
	import { scrollIntoViewWhen } from '../list-navigation/scroll-into-view.js';
	import { createPopup } from '../popup/create-popup.js';
	import { typeaheadIndex, typeaheadQuery } from '../list-navigation/typeahead.js';
	import type { SelectOption, SelectProps } from './select.js';

	let {
		label,
		options,
		value = $bindable(),
		name,
		form,
		required = false,
		description,
		error,
		placeholder,
		disabled = false,
		option: optionSnippet,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		onclick: consumerOnclick,
		onkeydown: consumerOnkeydown,
		onkeyup: consumerOnkeyup,
		onblur: consumerOnblur,
		...rest
	}: SelectProps = $props();

	const id = $props.id();
	const listboxId = `${id}-listbox`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const optionId = (index: number) => `${id}-option-${index}`;
	const popup = createPopup(id);
	const initialValue = untrack(() => value);

	let buttonId = $derived(idProp ?? `${id}-button`);
	/** The browser's message for a failed `required`, set when a submit or check finds it. */
	let constraintMessage: string | undefined = $state();
	let shownError = $derived(error || constraintMessage);
	let describedBy = $derived(
		fieldDescribedBy(id, { description, error: shownError }, consumerDescribedBy)
	);

	let selectedLabel = $derived(options.find((option) => option.value === value)?.label);
	let open = $state(false);
	let activeIndex = $state(-1);
	let activeOption = $derived(open ? options[activeIndex] : undefined);
	/**
	 * Whether the pointer, rather than a key or opening, moved the highlight last. A hovered option
	 * isn't scrolled into view: it already is, and scrolling could move another under the pointer.
	 */
	let hovered = $state(false);

	const query = typeaheadQuery();

	function show() {
		open = true;
		hovered = false;
		activeIndex = selectedIndex(options, value);
	}

	function close() {
		open = false;
		activeIndex = -1;
	}

	function commit(next: string | undefined) {
		close();
		if (next !== undefined) constraintMessage = undefined;
		if (next === value) return;
		value = next;
		onchange?.(value);
	}

	function select(option: SelectOption) {
		if (!option.disabled) commit(option.value);
	}

	// The pointer moves the keyboard's highlight rather than a second one of its own, as in Command.
	function hover(index: number) {
		if (options[index].disabled) return;
		activeIndex = index;
		hovered = true;
	}

	function selectActive() {
		if (activeOption) select(activeOption);
		else close();
	}

	function typeahead(character: string) {
		const typed = query.type(character);
		// Opening by typing searches on from the selected option, not the first one show() highlights.
		const from = open ? activeIndex : options.findIndex((option) => option.value === value);
		if (!open) show();
		const index = typeaheadIndex(options, typed, from);
		if (index !== -1) activeIndex = index;
	}

	function onkeydown(event: KeyboardEvent) {
		hovered = false;
		// Space selects, except as part of a typeahead query such as "Sri Lanka".
		if (query.types(event)) {
			event.preventDefault();
			typeahead(event.key);
			return;
		}

		if (!open) {
			switch (event.key) {
				case 'ArrowDown':
				case 'ArrowUp':
				case 'Enter':
				case ' ':
					event.preventDefault();
					show();
					break;
				case 'Home':
				case 'End':
					event.preventDefault();
					show();
					activeIndex = listboxIndex(options, activeIndex, event.key) ?? activeIndex;
					break;
			}
			return;
		}

		switch (event.key) {
			case 'Enter':
			case ' ':
				event.preventDefault();
				selectActive();
				return;
			case 'Escape':
				event.preventDefault();
				close();
				return;
			case 'Tab':
				selectActive();
				return;
		}

		if (event.key === 'ArrowUp' && event.altKey) {
			event.preventDefault();
			selectActive();
			return;
		}

		const next = listboxIndex(options, activeIndex, event.key);
		if (next !== undefined) {
			event.preventDefault();
			activeIndex = next;
		}
	}

	// A button clicks on the keyup of Space, which would close the list keydown just opened.
	function onkeyup(event: KeyboardEvent) {
		if (event.key === ' ') event.preventDefault();
	}

	// Leaving an open list picks its highlighted option, like Tab does, unless the pointer only
	// passed over it.
	function onblur() {
		if (!open) return;
		if (hovered) close();
		else selectActive();
	}

	function onclick() {
		if (open) {
			close();
			return;
		}
		// Safari on macOS doesn't focus a button it clicks, and the list needs focus for its keys
		// and to close when focus leaves: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus
		ref?.focus();
		show();
	}

	const restore = restoreOnReset<HTMLButtonElement>(() => {
		constraintMessage = undefined;
		commit(initialValue);
	});
</script>

<div class={['select', className]} {style} data-ui-field>
	<!--
		A label click would click the button, toggling the list; a native select only takes focus.
		Preventing mousedown keeps focus on an open list, so it doesn't pick an option on the way.
		The handlers only refine what a label click already does, and keyboard users reach the button
		itself, so the label needs no key handler.
	-->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<label
		for={buttonId}
		onmousedown={(event) => event.preventDefault()}
		onclick={(event) => {
			event.preventDefault();
			ref?.focus();
		}}
	>
		{label}
	</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control" {...popup.anchor}>
		<button
			{...rest}
			data-ui-field-input
			bind:this={ref}
			id={buttonId}
			type="button"
			role="combobox"
			aria-haspopup="listbox"
			aria-expanded={open}
			aria-controls={listboxId}
			aria-activedescendant={activeOption ? optionId(activeIndex) : undefined}
			aria-describedby={describedBy}
			aria-invalid={shownError ? 'true' : undefined}
			aria-required={required ? 'true' : undefined}
			{form}
			{disabled}
			onclick={composed(consumerOnclick, onclick)}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			onkeyup={composed(consumerOnkeyup, onkeyup)}
			onblur={composed(consumerOnblur, onblur)}
			{@attach restore}
		>
			<span class={['value', { placeholder: selectedLabel === undefined }]}>
				{selectedLabel ?? placeholder ?? ''}
			</span>
		</button>
		<input type="hidden" {name} {form} value={value ?? ''} {disabled} />
		{#if required}
			<HiddenConstraint
				value={value ?? ''}
				{form}
				{disabled}
				focus={() => ref?.focus()}
				onmessage={(message: string) => (constraintMessage = message)}
			/>
		{/if}
		<!--
			The chevron sits inline in a line of its own, centred in the control as the text's line is,
			so it rests on the text's baseline.
		-->
		<span class="chevron-line">
			<svg class="chevron" viewBox="0 0 20 20" aria-hidden="true">
				<path d="M1.3 5.65 10 14.35l8.7-8.7" />
			</svg>
		</span>

		<!-- Preventing mousedown keeps focus on the button, so clicking an option doesn't blur it first. -->
		<ul
			id={listboxId}
			role="listbox"
			aria-label={label}
			{...popup.target({ open, matchWidth: 'min' })}
			data-ui-popup-surface
			onmousedown={(event) => event.preventDefault()}
		>
			{#each options as option, index (option.value)}
				<!-- Options never take focus; the button handles their keyboard interaction via aria-activedescendant. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id={optionId(index)}
					role="option"
					data-ui-option
					aria-selected={index === activeIndex}
					aria-disabled={option.disabled}
					data-ui-highlighted={index === activeIndex ? '' : undefined}
					onclick={() => select(option)}
					onpointermove={(event) => {
						if (pointerMoved(event)) hover(index);
					}}
					{@attach scrollIntoViewWhen(!hovered && index === activeIndex)}
				>
					{#if optionSnippet}
						{@render optionSnippet(option)}
					{:else}
						{option.label}
					{/if}
				</li>
			{/each}
		</ul>
	</div>

	{#if shownError}
		<p id={errorId} class="error">{shownError}</p>
	{/if}
</div>

<style>
	:where(.select) {
		position: relative;
	}

	:where(.control) {
		position: relative;
	}

	:where(button) {
		display: block;
		/* Room for the chevron, which grows with the text, and a gap either side of it. */
		padding-inline: var(--ui-space-3) max(var(--ui-space-8), calc(2 * var(--ui-space-3) + 1cap));
		text-align: start;
	}

	:where(.value) {
		display: block;
		min-block-size: 1lh;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	:where(.placeholder) {
		color: var(--ui-color-fg-muted);

		/* Forced colors would draw it as a chosen value; a native placeholder is GrayText. */
		@media (forced-colors: active) {
			color: GrayText;
		}
	}

	:where(.description, .error) {
		margin: 0;
	}

	:where(.description) {
		color: var(--ui-color-fg-muted);
	}

	:where(.error) {
		color: var(--ui-color-danger);
	}

	:where(.chevron-line) {
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--ui-space-3);
		block-size: 1lh;
		margin-block: auto;
		pointer-events: none;
	}

	/*
		The ink spans the viewBox's width, 20 units to the text's cap height, centred on the cap
		height, and its stroke stays near a regular stem's at any font size.
	*/
	:where(.chevron) {
		inline-size: 1cap;
		block-size: 1cap;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:where(ul) {
		/* 100% is the space beside the button that the popup's position leaves it. */
		max-block-size: min(var(--select-max-block-size, var(--ui-listbox-max-block-size)), 100%);
		list-style: none;
	}
</style>
