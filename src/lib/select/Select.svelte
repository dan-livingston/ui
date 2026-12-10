<!--
	A button that opens a listbox of options to pick one from, following the WAI-ARIA
	"select-only combobox" pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/

	Where the pattern's keyboard table and its example script differ, it follows the script, as a
	native select does: Up Arrow opens on the selected option rather than the first, and Tab or
	focus leaving an open list picks the highlighted option.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { describedBy as joinIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { selectedIndex } from '../list-navigation/list-navigation.js';
	import { scrollIntoViewWhen } from '../list-navigation/scroll-into-view.js';
	import { createPopup } from '../popup/create-popup.js';
	import { isPrintableKey, typeaheadIndex } from '../list-navigation/typeahead.js';
	import { indexForKey, type SelectOption, type SelectProps } from './select.js';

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

	/** How long after the last keystroke typeahead starts a new search, as in a native select. */
	const typeaheadTimeout = 500;

	const id = $props.id();
	const listboxId = `${id}-listbox`;
	const descriptionId = `${id}-description`;
	const errorId = `${id}-error`;
	const optionId = (index: number) => `${id}-option-${index}`;
	const popup = createPopup(id);
	const initialValue = untrack(() => value);

	let buttonId = $derived(idProp ?? `${id}-button`);
	/** The browser's message for a failed `required`, set when a submit or check finds it. */
	let constraintMessage: string | undefined = $state();
	let shownError = $derived(error || constraintMessage);
	let describedBy = $derived(
		joinIds(description && descriptionId, shownError && errorId, consumerDescribedBy)
	);

	let selectedLabel = $derived(options.find((option) => option.value === value)?.label);
	let open = $state(false);
	let activeIndex = $state(-1);
	let activeOption = $derived(open ? options[activeIndex] : undefined);
	let validity: HTMLInputElement | undefined = $state();

	let typed = '';
	let typedTimer: ReturnType<typeof setTimeout> | undefined;

	function show() {
		open = true;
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

	function selectActive() {
		if (activeOption) select(activeOption);
		else close();
	}

	function typeahead(character: string) {
		clearTimeout(typedTimer);
		typed += character;
		typedTimer = setTimeout(() => (typed = ''), typeaheadTimeout);
		// Opening by typing searches on from the selected option, not the first one show() highlights.
		const from = open ? activeIndex : options.findIndex((option) => option.value === value);
		if (!open) show();
		const index = typeaheadIndex(options, typed, from);
		if (index !== -1) activeIndex = index;
	}

	function onkeydown(event: KeyboardEvent) {
		// Space selects, except as part of a typeahead query such as "Sri Lanka".
		if (isPrintableKey(event) && (event.key !== ' ' || typed !== '')) {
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
					activeIndex = indexForKey(options, activeIndex, event.key) ?? activeIndex;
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

		const next = indexForKey(options, activeIndex, event.key);
		if (next !== undefined) {
			event.preventDefault();
			activeIndex = next;
		}
	}

	// A button clicks on the keyup of Space, which would close the list keydown just opened.
	function onkeyup(event: KeyboardEvent) {
		if (event.key === ' ') event.preventDefault();
	}

	// Leaving an open list picks its highlighted option, like Tab does.
	function onblur() {
		if (open) selectActive();
	}

	function onclick() {
		if (open) {
			close();
			return;
		}
		// Safari on macOS doesn't focus a button it clicks, and the list needs focus for its keys
		// and to close when focus leaves.
		ref?.focus();
		show();
	}

	// The browser's own message would point at an input no one sees, so the select shows the
	// message itself.
	function oninvalid(event: Event & { currentTarget: HTMLInputElement }) {
		event.preventDefault();
		const input = event.currentTarget;
		constraintMessage = input.validationMessage;
		const controls = [...(input.form?.elements ?? [])] as HTMLInputElement[];
		const firstInvalid = controls.find(
			(control) => control.willValidate && !control.validity.valid
		);
		if (firstInvalid === input) ref?.focus();
	}

	const restore = restoreOnReset<HTMLButtonElement>(() => {
		constraintMessage = undefined;
		commit(initialValue);
		// The form reset this input to its default, which needn't be the value.
		if (validity) validity.value = value ?? '';
	});
</script>

<div class={['select', className]} {style}>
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
			<!--
				A button can't be required, so this input carries the constraint: the form won't submit
				while it's empty. Focus a script gives it, such as to the form's first invalid field, goes
				on to the button.
			-->
			<input
				bind:this={validity}
				class="validity"
				tabindex="-1"
				aria-hidden="true"
				autocomplete="off"
				required
				{form}
				{disabled}
				value={value ?? ''}
				onfocus={() => ref?.focus()}
				{oninvalid}
			/>
		{/if}
		<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 6l4 4 4-4" />
		</svg>

		<!-- Preventing mousedown keeps focus on the button, so clicking an option doesn't blur it first. -->
		<ul
			id={listboxId}
			role="listbox"
			aria-label={label}
			{...popup.target({ open, matchWidth: 'min' })}
			onmousedown={(event) => event.preventDefault()}
		>
			{#each options as option, index (option.value)}
				<!-- Options never take focus; the button handles their keyboard interaction via aria-activedescendant. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<li
					id={optionId(index)}
					role="option"
					aria-selected={index === activeIndex}
					aria-disabled={option.disabled}
					class={{ active: index === activeIndex }}
					onclick={() => select(option)}
					{@attach scrollIntoViewWhen(index === activeIndex)}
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
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
	}

	:where(button) {
		box-sizing: border-box;
		display: block;
		inline-size: 100%;
		margin: 0;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3) var(--ui-space-8);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;
		text-align: start;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}

		&:where([aria-invalid='true']) {
			border-color: var(--ui-color-danger);
		}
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

	:where(.validity) {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		inline-size: 100%;
		block-size: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		opacity: 0;
		pointer-events: none;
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

	:where(.chevron) {
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--ui-space-3);
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		margin-block: auto;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		pointer-events: none;
	}

	:where(ul) {
		box-sizing: border-box;
		/* 100% is the space beside the button that the popup's position leaves it. */
		max-block-size: min(var(--select-max-block-size, var(--ui-listbox-max-block-size)), 100%);
		overflow: auto;
		padding: var(--ui-space-1);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		list-style: none;
	}

	:where(li) {
		padding: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
		cursor: pointer;

		&:where(.active) {
			background: color-mix(in oklch, var(--ui-color-accent) 15%, transparent);

			@media (forced-colors: active) {
				background: Highlight;
				color: HighlightText;
			}
		}

		&:where([aria-disabled='true']) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}
</style>
