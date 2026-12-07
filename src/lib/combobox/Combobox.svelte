<!--
	An editable combobox with a filtered listbox popup, following the WAI-ARIA
	"combobox with list autocomplete" pattern: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import '../styles/tokens.css';
	import {
		labelContains,
		nextEnabledIndex,
		type ComboboxFilter,
		type ComboboxOption
	} from './combobox.js';

	interface Props {
		label: string;
		/** Option values must be unique. */
		options: ComboboxOption[];
		value?: string;
		name?: string;
		required?: boolean;
		description?: string;
		/** Marks the field invalid and shows this message. It doesn't block submission. */
		error?: string;
		placeholder?: string;
		disabled?: boolean;
		filter?: ComboboxFilter;
		option?: Snippet<[ComboboxOption]>;
		/** Shown when the query matches no options; receives the query. */
		empty?: Snippet<[string]>;
		onchange?: (value: string | undefined) => void;
	}

	let {
		label,
		options,
		value = $bindable(),
		name,
		required = false,
		description,
		error,
		placeholder,
		disabled = false,
		filter = labelContains,
		option: optionSnippet,
		empty,
		onchange
	}: Props = $props();

	const id = $props.id();
	const inputId = `${id}-input`;
	const listboxId = `${id}-listbox`;
	const descriptionId = `${id}-description`;
	const errorId = `${id}-error`;
	const optionId = (index: number) => `${id}-option-${index}`;
	const initialValue = untrack(() => value);

	let describedBy = $derived(
		[description && descriptionId, error && errorId].filter(Boolean).join(' ') || undefined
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

	const restoreOnReset: Attachment<HTMLInputElement> = (input) => {
		const form = input.form;
		if (!form) return;

		const onreset = (event: Event) => {
			// `reset` fires before the form clears its fields, so restore once it has.
			setTimeout(() => {
				if (event.defaultPrevented) return;
				commit(initialValue);
				input.value = query;
			});
		};

		form.addEventListener('reset', onreset);
		return () => form.removeEventListener('reset', onreset);
	};

	function scrollIntoViewWhen(active: boolean): Attachment<HTMLElement> {
		return (node) => {
			if (active) node.scrollIntoView({ block: 'nearest' });
		};
	}
</script>

<div class="combobox">
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control">
		<input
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
			{required}
			{disabled}
			value={query}
			{oninput}
			{onkeydown}
			{onblur}
			onclick={show}
			{@attach restoreOnReset}
		/>
		<input type="hidden" {name} value={value ?? ''} {disabled} />
		<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 6l4 4 4-4" />
		</svg>

		<!-- Preventing mousedown keeps focus in the input, so clicking an option doesn't blur it first. -->
		<ul
			id={listboxId}
			role="listbox"
			aria-label={label}
			hidden={!expanded}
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
					<div class="empty">{@render empty(query)}</div>
				{/if}
			</div>
		{/if}
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	.combobox {
		position: relative;
		display: inline-grid;
		gap: var(--ui-space-1);
		min-width: 16rem;
		color: var(--ui-color-fg);
		font: inherit;
	}

	.control {
		position: relative;
	}

	input {
		box-sizing: border-box;
		width: 100%;
		padding: var(--ui-space-2) var(--ui-space-8) var(--ui-space-2) var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;

		&:focus-visible {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:disabled {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}

		&[aria-invalid='true'] {
			border-color: var(--ui-color-danger);
		}
	}

	.description,
	.error {
		margin: 0;
	}

	.description {
		color: var(--ui-color-fg-muted);
	}

	.error {
		color: var(--ui-color-danger);
	}

	.chevron {
		position: absolute;
		top: 50%;
		right: var(--ui-space-3);
		width: var(--ui-icon-size);
		height: var(--ui-icon-size);
		translate: 0 -50%;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		pointer-events: none;
	}

	ul,
	.empty {
		position: absolute;
		top: 100%;
		right: 0;
		left: 0;
		z-index: var(--ui-z-popover);
		box-sizing: border-box;
		margin: var(--ui-space-1) 0 0;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
	}

	ul {
		max-height: var(--combobox-max-height, 15rem);
		overflow-y: auto;
		padding: var(--ui-space-1);
		list-style: none;

		&[hidden] {
			display: none;
		}
	}

	li {
		padding: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
		cursor: pointer;

		&.active {
			background: color-mix(in oklch, var(--ui-color-accent) 15%, transparent);
		}

		&[aria-disabled='true'] {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	.empty {
		padding: var(--ui-space-2) var(--ui-space-3);
	}
</style>
