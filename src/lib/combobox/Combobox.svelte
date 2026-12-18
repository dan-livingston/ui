<!--
	An editable combobox with a filtered listbox popup, following the WAI-ARIA
	"combobox with list autocomplete" pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

	With one option selectable, selection follows the highlighted option, as the pattern's examples
	do. With several (`multiple`), the list is multiselectable as ARIA 1.2 allows a combobox's
	listbox to be: aria-selected marks the selected options rather than the highlighted one, picking
	one toggles it and keeps the list open, and the input holds only the query, since the selection
	can't fit in it. The selected options are listed below the input instead.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../icon-button/icon-button.css';
	import '../popup/surface.css';
	import '../forms/field.css';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import HiddenConstraint from '../forms/HiddenConstraint.svelte';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { createPopup } from '../popup/create-popup.js';
	import {
		nextEnabledIndex,
		sameValues,
		toggledValue,
		valuesIn
	} from '../list-navigation/list-navigation.js';
	import { pointerMoved } from '../list-navigation/pointer-moved.js';
	import { scrollIntoViewWhen } from '../list-navigation/scroll-into-view.js';
	import { labelContains, type ComboboxOption, type ComboboxProps } from './combobox.js';

	let {
		label,
		options,
		value = $bindable([]),
		multiple = false,
		removeButtonLabel,
		name,
		form,
		required = false,
		description,
		error,
		placeholder,
		disabled = false,
		filter = labelContains,
		option: optionSnippet,
		empty,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		oninput: consumerOninput,
		onkeydown: consumerOnkeydown,
		onblur: consumerOnblur,
		onclick: consumerOnclick,
		...rest
	}: ComboboxProps = $props();

	const id = $props.id();
	const listboxId = `${id}-listbox`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const optionId = (index: number) => `${id}-option-${index}`;
	const popup = createPopup(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	/** The browser's message for a failed `required` on a multiple combobox's hidden constraint. */
	let constraintMessage: string | undefined = $state();
	const selectedLabelId = (index: number) => `${id}-selected-${index}`;

	const labelOf = (optionValue: string | undefined) =>
		options.find((option) => option.value === optionValue)?.label ?? '';

	let selected = $derived(valuesIn(options, value, multiple));
	let selectedOptions = $derived(options.filter((option) => selected.includes(option.value)));
	// A parent can fill the value after a failed submit, which settles the constraint.
	let shownError = $derived(error || (selected.length > 0 ? undefined : constraintMessage));
	// The input of a multiple combobox holds only the query, so it's described by what's selected.
	let describedBy = $derived(
		fieldDescribedBy(
			id,
			{ description, error: shownError },
			joinIds(
				...(multiple ? selectedOptions.map((_, index) => selectedLabelId(index)) : []),
				consumerDescribedBy
			)
		)
	);
	/** The text the input shows while the user isn't typing. */
	let settledText = $derived(multiple ? '' : labelOf(selected[0]));
	let query = $derived(settledText);
	let open = $state(false);
	let filtering = $state(false);
	let activeIndex = $state(-1);

	let visibleOptions = $derived(
		filtering ? options.filter((option) => filter(option, query)) : options
	);
	let expanded = $derived(open && visibleOptions.length > 0);
	let activeOption = $derived(expanded ? visibleOptions[activeIndex] : undefined);
	// Only the keyboard, opening and picking scroll the highlighted option into view: a hovered one is
	// already in view, and scrolling it could move another under the pointer.
	let scrollToActive = $state(true);

	function close() {
		open = false;
		filtering = false;
		activeIndex = -1;
	}

	function commit(next: string[]) {
		if (next.length > 0) constraintMessage = undefined;
		if (sameValues(next, selected)) return;
		value = next;
		onchange?.(next);
	}

	/** Selects `next` alone, or nothing, and closes the list. */
	function settle(next: string[]) {
		query = multiple ? '' : labelOf(next[0]);
		close();
		commit(next);
	}

	function select(option: ComboboxOption) {
		if (option.disabled) return;
		if (!multiple) {
			settle([option.value]);
			return;
		}
		// The query has done its work, so the whole list comes back with the toggled option still highlighted.
		query = '';
		filtering = false;
		activeIndex = options.indexOf(option);
		scrollToActive = true;
		commit(toggledValue(options, selected, option));
	}

	function remove(option: ComboboxOption) {
		commit(selected.filter((selectedValue) => selectedValue !== option.value));
		// The button is gone, so focus would fall to the page.
		ref?.focus();
	}

	function revert() {
		query = settledText;
		close();
	}

	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		query = event.currentTarget.value;
		open = true;
		filtering = true;
		activeIndex = -1;
	}

	function onblur() {
		if (!multiple && query.trim() === '') settle([]);
		else revert();
	}

	function show() {
		if (open) return;
		open = true;
		scrollToActive = true;
		activeIndex = visibleOptions.findIndex(
			(option) => selected.includes(option.value) && !option.disabled
		);
	}

	// The pointer moves the keyboard's highlight rather than a second one of its own, as in Command.
	function hover(index: number) {
		if (visibleOptions[index].disabled) return;
		activeIndex = index;
		scrollToActive = false;
	}

	function move(step: 1 | -1) {
		if (!open) {
			show();
			if (activeIndex !== -1) return;
		}
		activeIndex = nextEnabledIndex(visibleOptions, activeIndex, step);
	}

	function onkeydown(event: KeyboardEvent) {
		scrollToActive = true;
		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				if (event.altKey) show();
				else move(1);
				break;
			case 'ArrowUp':
				event.preventDefault();
				if (event.altKey) close();
				else move(-1);
				break;
			case 'ArrowLeft':
			case 'ArrowRight':
			case 'Home':
			case 'End':
				activeIndex = -1;
				break;
			case 'Enter':
				// Unfinished text would submit a value the input doesn't show, and pass `required`.
				if (open || query !== settledText) {
					event.preventDefault();
					if (activeOption) select(activeOption);
				}
				break;
			case 'Escape':
				if (open) {
					event.preventDefault();
					revert();
				} else if (multiple) {
					// Clearing every selection at once would be too easy to do by accident.
					query = '';
				} else {
					settle([]);
				}
				break;
		}
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		constraintMessage = undefined;
		settle(valuesIn(options, initialValue, multiple));
		input.value = query;
	});
</script>

<div class={['combobox', className]} {style} data-ui-field>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control" {...popup.anchor}>
		<input
			{...rest}
			data-ui-field-input
			bind:this={ref}
			id={inputId}
			type="text"
			role="combobox"
			autocomplete="off"
			aria-autocomplete="list"
			aria-expanded={expanded}
			aria-controls={listboxId}
			aria-activedescendant={activeOption ? optionId(activeIndex) : undefined}
			aria-describedby={describedBy}
			aria-invalid={shownError ? 'true' : undefined}
			aria-required={multiple && required ? 'true' : undefined}
			{placeholder}
			{form}
			required={!multiple && required}
			{disabled}
			value={query}
			oninput={composed(consumerOninput, oninput)}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			onblur={composed(consumerOnblur, onblur)}
			onclick={composed(consumerOnclick, show)}
			{@attach restore}
		/>
		{#if multiple}
			{#each selected as selectedValue (selectedValue)}
				<input type="hidden" {name} {form} value={selectedValue} {disabled} />
			{/each}
			{#if required}
				<HiddenConstraint
					value={selected.length > 0 ? 'selected' : ''}
					{form}
					{disabled}
					focus={() => ref?.focus()}
					onmessage={(message: string) => (constraintMessage = message)}
				/>
			{/if}
		{:else}
			<input type="hidden" {name} {form} value={selected[0] ?? ''} {disabled} />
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

		<!-- Preventing mousedown keeps focus in the input, so clicking an option doesn't blur it first. -->
		<ul
			id={listboxId}
			role="listbox"
			aria-label={label}
			aria-multiselectable={multiple ? 'true' : undefined}
			{...popup.target({ open: expanded, matchWidth: 'exact' })}
			data-ui-popup-surface
			onmousedown={(event) => event.preventDefault()}
		>
			{#each visibleOptions as option, index (option.value)}
				<!-- Options never take focus; the input handles their keyboard interaction via aria-activedescendant. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id={optionId(index)}
					role="option"
					data-ui-option
					aria-selected={multiple ? selected.includes(option.value) : index === activeIndex}
					aria-disabled={option.disabled}
					data-ui-highlighted={index === activeIndex ? '' : undefined}
					onclick={() => select(option)}
					onpointermove={(event) => {
						if (pointerMoved(event)) hover(index);
					}}
					{@attach scrollIntoViewWhen(scrollToActive && index === activeIndex)}
				>
					{#if multiple}
						<svg class="check" viewBox="0 0 16 16" aria-hidden="true">
							<path d="M3.5 8.5l3 3 6-7" />
						</svg>
					{/if}
					<span class="content">
						{#if optionSnippet}
							{@render optionSnippet(option)}
						{:else}
							{option.label}
						{/if}
					</span>
				</li>
			{/each}
		</ul>

		{#if empty}
			<!-- The live region stays mounted so screen readers announce the message when it appears inside. -->
			<div role="status">
				{#if open && visibleOptions.length === 0}
					<div
						class="empty"
						{...popup.target({ open: true, matchWidth: 'exact' })}
						data-ui-popup-surface
					>
						{@render empty(query)}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	{#if multiple && selectedOptions.length > 0}
		<ul class="selection">
			{#each selectedOptions as option, index (option.value)}
				<li>
					<span id={selectedLabelId(index)}>{option.label}</span>
					{#if removeButtonLabel}
						<button
							type="button"
							data-ui-icon-button
							aria-label={removeButtonLabel(option.label)}
							disabled={disabled || option.disabled}
							onclick={() => remove(option)}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<path d="M4 4l8 8M12 4l-8 8" />
							</svg>
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if shownError}
		<p id={errorId} class="error">{shownError}</p>
	{/if}
</div>

<style>
	:where(.combobox) {
		position: relative;
	}

	:where(.control) {
		position: relative;
	}

	:where(input) {
		/* Room for the chevron, which grows with the text, and a gap either side of it. */
		padding-inline: var(--ui-space-3) max(var(--ui-space-8), calc(2 * var(--ui-space-3) + 1cap));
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

	:where([role='listbox']) {
		/* 100% is the space beside the input that the popup's position leaves it. */
		max-block-size: min(var(--combobox-max-block-size, var(--ui-listbox-max-block-size)), 100%);
		list-style: none;
	}

	:where([aria-multiselectable='true'] > li) {
		display: grid;
		grid-template-columns: var(--ui-icon-size) 1fr;
		align-items: center;
		gap: var(--ui-space-2);
	}

	/*
		Drawn like Listbox's check, and kept a copy: only the two listboxes share this row, and Menu's
		checked items lay theirs out differently.
	*/
	:where(.check) {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		visibility: hidden;
	}

	:where([aria-selected='true'] > .check) {
		visibility: visible;
	}

	:where(.content) {
		min-inline-size: 0;
	}

	:where(.selection) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;

		& :where(li) {
			display: flex;
			align-items: center;
			gap: var(--ui-space-1);
			padding-block: var(--ui-space-1);
			padding-inline: var(--ui-space-2);
			border: var(--ui-border-width) solid var(--ui-color-border);
			border-radius: var(--ui-radius-md);
			background: var(--ui-color-bg);
		}

		& :where(button) {
			margin-block: calc(-1 * var(--ui-space-1));
			margin-inline-end: calc(-1 * var(--ui-space-1));
		}

		& :where(button:disabled) {
			background: transparent;
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.empty) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
	}
</style>
