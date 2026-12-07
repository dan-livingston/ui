<!--
	An editable combobox with a filtered listbox popup, following the WAI-ARIA
	"combobox with list autocomplete" pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import '../styles/tokens.css';
	import { createPopup } from '../popup/create-popup.js';
	import {
		labelContains,
		nextEnabledIndex,
		type ComboboxOption,
		type ComboboxProps
	} from './combobox.js';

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
	const descriptionId = `${id}-description`;
	const errorId = `${id}-error`;
	const optionId = (index: number) => `${id}-option-${index}`;
	const popup = createPopup(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(
		[description && descriptionId, error && errorId, consumerDescribedBy]
			.filter(Boolean)
			.join(' ') || undefined
	);

	const labelOf = (optionValue: string | undefined) =>
		options.find((option) => option.value === optionValue)?.label ?? '';

	let selectedLabel = $derived(labelOf(value));
	let query = $derived(selectedLabel);
	let open = $state(false);
	let filtering = $state(false);
	let activeIndex = $state(-1);

	let visibleOptions = $derived(
		filtering ? options.filter((option) => filter(option, query)) : options
	);
	let expanded = $derived(open && visibleOptions.length > 0);
	let activeOption = $derived(expanded ? visibleOptions[activeIndex] : undefined);

	function close() {
		open = false;
		filtering = false;
		activeIndex = -1;
	}

	function commit(next: string | undefined) {
		query = labelOf(next);
		close();
		if (next === value) return;
		value = next;
		onchange?.(value);
	}

	function select(option: ComboboxOption) {
		if (!option.disabled) commit(option.value);
	}

	function revert() {
		query = selectedLabel;
		close();
	}

	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		query = event.currentTarget.value;
		open = true;
		filtering = true;
		activeIndex = -1;
	}

	function onblur() {
		if (query.trim() === '') commit(undefined);
		else revert();
	}

	function show() {
		if (open) return;
		open = true;
		activeIndex = visibleOptions.findIndex((option) => option.value === value && !option.disabled);
	}

	function move(step: 1 | -1) {
		if (!open) {
			show();
			if (activeIndex !== -1) return;
		}
		activeIndex = nextEnabledIndex(visibleOptions, activeIndex, step);
	}

	function onkeydown(event: KeyboardEvent) {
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
				if (open || query !== selectedLabel) {
					event.preventDefault();
					if (activeOption) select(activeOption);
				}
				break;
			case 'Escape':
				if (open) {
					event.preventDefault();
					revert();
				} else {
					commit(undefined);
				}
				break;
		}
	}

	// Listening on the document (or shadow root) rather than the form follows a `form` attribute
	// that changes or names a form rendered later. `reset` doesn't cross shadow boundaries.
	const restoreOnReset: Attachment<HTMLInputElement> = (input) => {
		const root = input.getRootNode();
		const onreset = (event: Event) => {
			if (event.target !== input.form) return;
			// `reset` fires before the form clears its fields, so restore once it has.
			setTimeout(() => {
				if (event.defaultPrevented) return;
				commit(initialValue);
				input.value = query;
			});
		};

		root.addEventListener('reset', onreset, true);
		return () => root.removeEventListener('reset', onreset, true);
	};

	type InputEvent<E extends Event> = E & { currentTarget: EventTarget & HTMLInputElement };

	function composed<E extends Event>(
		consumer: ((event: InputEvent<E>) => unknown) | null | undefined,
		own: (event: InputEvent<E>) => void
	) {
		return (event: InputEvent<E>) => {
			consumer?.(event);
			if (!event.defaultPrevented) own(event);
		};
	}

	function scrollIntoViewWhen(active: boolean): Attachment<HTMLElement> {
		return (node) => {
			if (active) node.scrollIntoView({ block: 'nearest' });
		};
	}
</script>

<div class={['combobox', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control" {...popup.anchor}>
		<input
			{...rest}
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
			aria-invalid={error ? 'true' : undefined}
			{placeholder}
			{form}
			{required}
			{disabled}
			value={query}
			oninput={composed(consumerOninput, oninput)}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			onblur={composed(consumerOnblur, onblur)}
			onclick={composed(consumerOnclick, show)}
			{@attach restoreOnReset}
		/>
		<input type="hidden" {name} {form} value={value ?? ''} {disabled} />
		<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 6l4 4 4-4" />
		</svg>

		<!-- Preventing mousedown keeps focus in the input, so clicking an option doesn't blur it first. -->
		<ul
			id={listboxId}
			role="listbox"
			aria-label={label}
			{...popup.target({ open: expanded, matchWidth: 'exact' })}
			onmousedown={(event) => event.preventDefault()}
		>
			{#each visibleOptions as option, index (option.value)}
				<!-- Options never take focus; the input handles their keyboard interaction via aria-activedescendant. -->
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

		{#if empty}
			<!-- The live region stays mounted so screen readers announce the message when it appears inside. -->
			<div role="status">
				{#if open && visibleOptions.length === 0}
					<div class="empty" {...popup.target({ open: true, matchWidth: 'exact' })}>
						{@render empty(query)}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.combobox) {
		position: relative;
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: 16rem;
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
	}

	:where(input) {
		box-sizing: border-box;
		inline-size: 100%;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3) var(--ui-space-8);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;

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

	:where(ul, .empty) {
		box-sizing: border-box;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
	}

	:where(ul) {
		/* 100% is the space beside the input that the popup's position leaves it. */
		max-block-size: min(var(--combobox-max-block-size, 15rem), 100%);
		overflow: auto;
		padding: var(--ui-space-1);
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

	:where(.empty) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
	}
</style>
