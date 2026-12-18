<!--
	A list of options to select one or more from, following the WAI-ARIA listbox pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/listbox/

	Focus stays on the list, and the focused option is announced through aria-activedescendant.
	With one option selectable, selection follows focus, as in a native list select. With several,
	it follows the pattern's recommended model, which needs no key held while moving: Space toggles
	the focused option, and Shift with the arrows, Space, Home and End selects as it moves.

	Disabled options are skipped, as in a native select and Select, rather than focused as the APG's
	general guidance prefers. Selection is shown with aria-selected in both modes, as in Select,
	not aria-checked, which the pattern suggests for multiple selection with a check mark.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../popup/surface.css';
	import '../forms/field.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import HiddenConstraint from '../forms/HiddenConstraint.svelte';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { firstSelectedIndex, sameValues, valuesIn } from '../list-navigation/list-navigation.js';
	import { listboxIndex } from '../list-navigation/listbox-index.js';
	import { pointerMoved } from '../list-navigation/pointer-moved.js';
	import { scrollIntoViewWhen } from '../list-navigation/scroll-into-view.js';
	import { typeaheadIndex, typeaheadQuery } from '../list-navigation/typeahead.js';
	import {
		allToggledValues,
		rangeValues,
		toggledValues,
		type ListboxOption,
		type ListboxProps
	} from './listbox.js';

	let {
		label,
		options,
		value = $bindable([]),
		multiple = false,
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		option: optionSnippet,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-labelledby': consumerLabelledby,
		'aria-describedby': consumerDescribedBy,
		onkeydown: consumerOnkeydown,
		onfocus: consumerOnfocus,
		onblur: consumerOnblur,
		onpointerleave: consumerOnpointerleave,
		...rest
	}: ListboxProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const optionId = (index: number) => `${id}-option-${index}`;
	const initialValue = untrack(() => value);

	let listId = $derived(idProp ?? `${id}-listbox`);
	/** The browser's message for a failed `required`, set when a submit or check finds it. */
	let constraintMessage: string | undefined = $state();
	let shownError = $derived(error || constraintMessage);
	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(
		fieldDescribedBy(id, { description, error: shownError }, consumerDescribedBy)
	);

	let selected = $derived(valuesIn(options, value, multiple));
	/**
	 * The highlighted option: the focused one while the list has focus, else the one under the
	 * pointer, or -1.
	 */
	let activeIndex = $state(-1);
	let focused = $state(false);
	// Only the keyboard and focus scroll the highlighted option into view: a hovered one is already
	// in view, and scrolling it could move another under the pointer, or the page.
	let scrollToActive = $state(true);
	let activeOption = $derived(options[activeIndex] as ListboxOption | undefined);
	/** The option last selected, which Shift+Space selects on from. */
	let anchorIndex = -1;

	const query = typeaheadQuery();

	function commit(next: string[]) {
		if (next.length > 0) constraintMessage = undefined;
		if (sameValues(next, selected)) return;
		value = next;
		onchange?.(next);
	}

	/** Toggles the option at `index` in a multiple listbox, remembering it if it's now selected. */
	function toggle(index: number) {
		const next = toggledValues(options, selected, options[index]);
		if (next.includes(options[index].value)) anchorIndex = index;
		commit(next);
	}

	/** Selects the options from the one last selected to the focused one. */
	function selectRange() {
		const from = anchorIndex === -1 ? activeIndex : anchorIndex;
		commit(rangeValues(options, selected, from, activeIndex));
		anchorIndex = activeIndex;
	}

	/** Selects the options from the focused one to the one at `to`, then focuses that one. */
	function selectTo(to: number) {
		if (activeIndex === -1 || to === -1) return;
		commit(rangeValues(options, selected, activeIndex, to));
		anchorIndex = to;
		activeIndex = to;
	}

	/** Focuses the option at `index`, selecting it alone unless the listbox is multiple. */
	function moveTo(index: number) {
		if (index === -1) return;
		activeIndex = index;
		if (!multiple) commit([options[index].value]);
	}

	function typeahead(character: string) {
		const index = typeaheadIndex(options, query.type(character), activeIndex);
		if (index !== -1) moveTo(index);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLUListElement>) {
		scrollToActive = true;
		// Options that change while the list has focus can leave the focused index past their end.
		if (activeIndex !== -1 && !activeOption) activeIndex = firstSelectedIndex(options, selected);
		if (disabled || activeIndex === -1) return;
		const { key, shiftKey } = event;
		const commandKey = event.ctrlKey || event.metaKey;

		// Space toggles, except as part of a typeahead query such as "Sri Lanka".
		if (query.types(event)) {
			event.preventDefault();
			typeahead(key);
			return;
		}

		if (key === ' ') {
			event.preventDefault();
			if (!multiple) moveTo(activeIndex);
			else if (shiftKey) selectRange();
			else toggle(activeIndex);
			return;
		}

		if (multiple && commandKey && !event.altKey) {
			if (key.toLowerCase() === 'a' && !shiftKey) {
				event.preventDefault();
				commit(allToggledValues(options, selected));
			} else if (shiftKey && (key === 'Home' || key === 'End')) {
				event.preventDefault();
				selectTo(listboxIndex(options, activeIndex, key) ?? -1);
			}
			return;
		}

		// Modified keys belong to the browser and assistive technology.
		if (event.altKey || commandKey) return;
		const next = listboxIndex(options, activeIndex, key);
		if (next === undefined) return;
		event.preventDefault();
		if (multiple && shiftKey && (key === 'ArrowDown' || key === 'ArrowUp')) {
			if (next === activeIndex) return;
			activeIndex = next;
			toggle(next);
			return;
		}
		moveTo(next);
	}

	function onfocus() {
		focused = true;
		scrollToActive = true;
		activeIndex = firstSelectedIndex(options, selected);
	}

	function onblur() {
		focused = false;
		activeIndex = -1;
	}

	// The pointer moves the keyboard's highlight rather than a second one of its own, as in Command.
	function hover(index: number) {
		if (disabled || options[index].disabled) return;
		activeIndex = index;
		scrollToActive = false;
	}

	// Without focus, the highlight only follows the pointer, so it goes when the pointer does.
	function onpointerleave() {
		if (!focused) activeIndex = -1;
	}

	function onclick(index: number) {
		if (disabled || options[index].disabled) return;
		// The option's mousedown kept focus from moving, so the list takes it here.
		ref?.focus();
		activeIndex = index;
		if (multiple) toggle(index);
		else moveTo(index);
	}

	// The list isn't a form control, so this input, which submits nothing, follows the form for it.
	const restore = restoreOnReset<HTMLInputElement>(() => {
		constraintMessage = undefined;
		anchorIndex = -1;
		commit(valuesIn(options, initialValue, multiple));
	});
</script>

<div class={['listbox', className]} {style} data-ui-field>
	<div id={labelId} class="label">{label}</div>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control">
		<ul
			{...rest}
			data-ui-field-input
			bind:this={ref}
			id={listId}
			role="listbox"
			tabindex={disabled ? undefined : 0}
			aria-labelledby={labelledBy}
			aria-describedby={describedBy}
			aria-multiselectable={multiple ? 'true' : undefined}
			aria-activedescendant={focused && activeOption ? optionId(activeIndex) : undefined}
			aria-disabled={disabled ? 'true' : undefined}
			aria-invalid={shownError ? 'true' : undefined}
			aria-required={required ? 'true' : undefined}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			onfocus={composed(consumerOnfocus, onfocus)}
			onblur={composed(consumerOnblur, onblur)}
			onpointerleave={composed(consumerOnpointerleave, onpointerleave)}
		>
			{#each options as option, index (option.value)}
				<!--
					Options never take focus; the list handles their keyboard interaction via
					aria-activedescendant. Focusing the list on mousedown would scroll to the selected
					option, which could move this one out from under the pointer before the click.
				-->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id={optionId(index)}
					role="option"
					data-ui-option
					aria-selected={selected.includes(option.value)}
					aria-disabled={option.disabled ? 'true' : undefined}
					data-ui-highlighted={index === activeIndex ? '' : undefined}
					onmousedown={(event) => event.preventDefault()}
					onclick={() => onclick(index)}
					onpointermove={(event) => {
						if (pointerMoved(event)) hover(index);
					}}
					{@attach scrollIntoViewWhen(scrollToActive && index === activeIndex)}
				>
					<svg class="check" viewBox="0 0 16 16" aria-hidden="true">
						<path d="M3.5 8.5l3 3 6-7" />
					</svg>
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

		{#if multiple}
			{#each selected as selectedValue (selectedValue)}
				<input type="hidden" {name} {form} value={selectedValue} {disabled} />
			{/each}
		{:else}
			<input type="hidden" {name} {form} value={selected[0] ?? ''} {disabled} />
		{/if}
		<input type="hidden" {form} disabled {@attach restore} />
		{#if required}
			<HiddenConstraint
				value={selected.length > 0 ? 'selected' : ''}
				{form}
				{disabled}
				focus={() => ref?.focus()}
				onmessage={(message: string) => (constraintMessage = message)}
			/>
		{/if}
	</div>

	{#if shownError}
		<p id={errorId} class="error">{shownError}</p>
	{/if}
</div>

<style>
	:where(.control) {
		position: relative;
		display: grid;
	}

	:where(ul) {
		max-block-size: var(--listbox-max-block-size, var(--ui-listbox-max-block-size));
		overflow: auto;
		padding: var(--ui-space-1);
		list-style: none;
	}

	:where(li) {
		display: grid;
		grid-template-columns: var(--ui-icon-size) 1fr;
		align-items: center;
		gap: var(--ui-space-2);
	}

	:where(ul[aria-disabled='true'] li) {
		cursor: inherit;
	}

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

	:where(.description, .error) {
		margin: 0;
	}

	:where(.description) {
		color: var(--ui-color-fg-muted);
	}

	:where(.error) {
		color: var(--ui-color-danger);
	}
</style>
