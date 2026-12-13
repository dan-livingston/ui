<!--
	A single-line field the user types text into. The APG has no pattern for one: it's a native text
	input, implementing the WAI-ARIA textbox role: https://www.w3.org/TR/wai-aria-1.2/#textbox

	Its label names it, and its description and error describe it. Enter submits the form, as in a
	native text input.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import type { TextFieldProps } from './text-field.js';

	let {
		label,
		value = $bindable(''),
		type = 'text',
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
	}: TextFieldProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	// A hidden input reflects its value to its `value` attribute, where a password would sit in
	// plain text, out of reach of tools that mask password inputs, so a password submits itself.
	// It keeps doing so once shown as text, as a show-password toggle does.
	let wasPassword = $state(untrack(() => type === 'password'));
	$effect.pre(() => {
		if (type === 'password') wasPassword = true;
	});
	let submitsItself = $derived(wasPassword || type === 'password');
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	function commit(next: string) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		commit(event.currentTarget.value);
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		input.value = value;
	});
</script>

<div class={['text-field', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<input
		{...rest}
		bind:this={ref}
		id={inputId}
		{type}
		role={undefined}
		name={submitsItself ? name : undefined}
		{value}
		{form}
		{required}
		{disabled}
		aria-describedby={describedBy}
		aria-invalid={error ? 'true' : undefined}
		oninput={composed(consumerOninput, oninput)}
		{@attach restore}
	/>
	{#if !submitsItself}
		<input type="hidden" {name} {form} {value} {disabled} />
	{/if}

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.text-field) {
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
</style>
