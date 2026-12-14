<!--
	A single-line field the user types a search into. The APG has no pattern for one: it implements
	the WAI-ARIA searchbox role: https://www.w3.org/TR/wai-aria-1.2/#searchbox

	Its label names it, and its description and error describe it. Escape empties it, as does the
	clear button, which keyboard users don't need and so stays out of the tab order. Enter calls
	`onsearch`, and submits the form the field is in, as in a native search input.

	The input is a text input with the searchbox role rather than a native search input: browsers
	draw a search input's own clear button, which they don't let a stylesheet replace at zero
	specificity, and only some of them clear it on Escape.

	The input submits its own text under `name`, with no hidden input, so text typed before the
	page hydrates still submits.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import '../icon-button/icon-button.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import type { SearchFieldProps } from './search-field.js';

	let {
		label,
		value = $bindable(''),
		clearLabel,
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		readonly = false,
		enterkeyhint = 'search',
		onchange,
		onsearch,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		oninput: consumerOninput,
		onkeydown: consumerOnkeydown,
		...rest
	}: SearchFieldProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));
	let clearable = $derived(value !== '' && !disabled && !readonly);

	function commit(next: string) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function oninput(event: ElementEvent<Event, HTMLInputElement>) {
		commit(event.currentTarget.value);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLInputElement>) {
		// During an input method's composition, Enter picks the composed text and Escape cancels it.
		if (event.isComposing) return;
		if (event.key === 'Enter') {
			onsearch?.(value);
		} else if (event.key === 'Escape' && clearable) {
			// Only an Escape that clears is taken, so one in an empty field still closes a popup around it.
			event.preventDefault();
			commit('');
		}
	}

	function clear() {
		commit('');
		ref?.focus();
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		input.value = value;
	});
</script>

<div class={['search-field', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class={['control', { disabled }]}>
		<svg class="search-icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M10.5 10.5L14 14M11.5 7a4.5 4.5 0 1 1-9 0a4.5 4.5 0 1 1 9 0" />
		</svg>
		<input
			{...rest}
			bind:this={ref}
			id={inputId}
			type="text"
			role="searchbox"
			{name}
			{value}
			{form}
			{required}
			{disabled}
			{readonly}
			{enterkeyhint}
			aria-describedby={describedBy}
			aria-invalid={error ? 'true' : undefined}
			oninput={composed(consumerOninput, oninput)}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
			{@attach restore}
		/>
		{#if clearable && clearLabel}
			<button
				type="button"
				class="clear"
				data-ui-icon-button
				tabindex="-1"
				aria-label={clearLabel}
				onclick={clear}
			>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
			</button>
		{/if}
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.search-field) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
		display: grid;

		&:where(.disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.search-icon) {
		position: absolute;
		inset-block: 0;
		inset-inline-start: var(--ui-space-3);
		margin-block: auto;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: var(--ui-color-fg-muted);
		stroke-width: 1.5;
		pointer-events: none;
	}

	:where(input) {
		box-sizing: border-box;
		inline-size: 100%;
		padding-block: var(--ui-space-2);
		padding-inline-start: calc(var(--ui-space-3) + var(--ui-icon-size) + var(--ui-space-2));
		/* Room for the clear button whether or not it shows, so the text doesn't shift. */
		padding-inline-end: calc(var(--ui-space-1) * 3 + var(--ui-icon-size));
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
			cursor: inherit;
		}

		&:where([aria-invalid='true']) {
			border-color: var(--ui-color-danger);
		}
	}

	:where(.clear) {
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--ui-space-1);
		margin-block: auto;
		block-size: fit-content;
		color: var(--ui-color-fg-muted);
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
