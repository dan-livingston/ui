<!--
	A field the user types several lines of text into. The APG has no pattern for one: it's a native
	textarea, implementing the WAI-ARIA textbox role with aria-multiline:
	https://www.w3.org/TR/wai-aria-1.2/#textbox

	Its label names it, and its description and error describe it. Enter starts a new line, as in a
	native textarea, so it never submits the form.

	The textarea submits its own text under `name`, with no hidden input, so text typed before the
	page hydrates still submits and autofill sees the name; with `wrap="hard"` it submits the text
	wrapped, as a native textarea does.
-->
<script lang="ts">
	import { BROWSER } from 'esm-env';
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { serverText, type TextAreaProps } from './text-area.js';

	let {
		label,
		value = $bindable(''),
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		oninput: consumerOninput,
		...rest
	}: TextAreaProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let textareaId = $derived(idProp ?? `${id}-textarea`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));
	// Hydrating sets the textarea's value from `value`, so only the server needs `serverText`.
	let served = $derived(BROWSER ? value : serverText(value));

	function commit(next: string) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function oninput(event: ElementEvent<Event, HTMLTextAreaElement>) {
		commit(event.currentTarget.value);
	}

	const restore = restoreOnReset<HTMLTextAreaElement>((textarea) => {
		commit(initialValue);
		textarea.value = value;
	});
</script>

<div class={['text-area', className]} {style}>
	<label for={textareaId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<textarea
		{...rest}
		bind:this={ref}
		id={textareaId}
		role={undefined}
		{name}
		value={served}
		{form}
		{required}
		{disabled}
		aria-describedby={describedBy}
		aria-invalid={error ? 'true' : undefined}
		oninput={composed(consumerOninput, oninput)}
		{@attach restore}></textarea>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.text-area) {
		display: inline-grid;
		gap: var(--ui-space-1);
		min-inline-size: var(--ui-field-min-inline-size);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(textarea) {
		box-sizing: border-box;
		inline-size: 100%;
		margin: 0;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: inherit;
		font: inherit;
		/* Only along the block axis: a wider box would overflow the field's own column. */
		resize: block;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
			resize: none;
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
</style>
