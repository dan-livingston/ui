<!--
	A control the user turns on or off, following the WAI-ARIA switch pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/switch/

	A native checkbox with the switch role, as in the pattern's HTML checkbox example, takes focus,
	toggles with Space and a click on it or its label, and carries `required`. It sits invisibly
	over the track that draws it. Assistive technology reads its native checked state, so it takes
	no `aria-checked`, which ARIA in HTML forbids on a checkbox.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import type { SwitchProps } from './switch.js';

	let {
		label,
		checked = $bindable(false),
		value = 'on',
		name,
		form,
		required,
		description,
		error,
		disabled = false,
		onchange,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		'aria-labelledby': consumerLabelledby,
		...rest
	}: SwitchProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const { description: descriptionId, error: errorId } = fieldIds(id);

	let inputId = $derived(idProp ?? `${id}-input`);
	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	const initialChecked = untrack(() => checked);

	function commit(next: boolean) {
		if (next === checked) return;
		checked = next;
		onchange?.(next);
	}

	function onchangeInput(event: Event & { currentTarget: HTMLInputElement }) {
		commit(event.currentTarget.checked);
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialChecked);
		input.checked = checked;
	});
</script>

<div class={['switch', className]} {style}>
	<label id={labelId} class="label" for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<span class="control">
		<input
			{...rest}
			bind:this={ref}
			id={inputId}
			type="checkbox"
			role="switch"
			{checked}
			{form}
			{required}
			{disabled}
			aria-checked={undefined}
			aria-labelledby={labelledBy}
			aria-describedby={describedBy}
			aria-invalid={error ? 'true' : undefined}
			onchange={onchangeInput}
			{@attach restore}
		/>
		<span class="track"><span class="thumb"></span></span>
	</span>
	<input type="hidden" {name} {form} {value} disabled={disabled || !checked} />

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.switch) {
		display: inline-grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-2);
		color: var(--ui-color-fg);
		font: inherit;
	}

	/* The label comes first in the source, so it names the switch before anything describes it. */
	:where(.label) {
		grid-area: 1 / 2;
	}

	:where(.description, .error) {
		grid-column: 2;
		margin: 0;
	}

	:where(.description) {
		color: var(--ui-color-fg-muted);
	}

	:where(.error) {
		color: var(--ui-color-danger);
	}

	:where(.control) {
		grid-area: 1 / 1;
		position: relative;
		display: inline-grid;
	}

	/* Invisible over the track, so a press anywhere on it lands on the input. */
	:where(input[role='switch']) {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;

		&:where(:disabled) {
			cursor: not-allowed;
		}
	}

	:where(.track) {
		display: grid;
		align-items: center;
		box-sizing: content-box;
		inline-size: calc(var(--ui-space-4) * 2);
		block-size: var(--ui-space-4);
		/* Half a step: a thin ring of track around the thumb, which a full step would make look loose. */
		padding: calc(var(--ui-space-1) / 2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		/* Fully rounded ends, whatever the track's size. */
		border-radius: calc(infinity * 1px);
		background: var(--ui-color-bg);
	}

	:where(.thumb) {
		inline-size: var(--ui-space-4);
		block-size: var(--ui-space-4);
		border-radius: 50%;
		background: var(--ui-color-fg-muted);

		@media (forced-colors: active) {
			background: CanvasText;
		}

		@media (prefers-reduced-motion: no-preference) {
			transition: margin-inline-start 150ms ease;
		}
	}

	:where(input:checked + .track) {
		border-color: var(--ui-color-accent);
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			border-color: SelectedItem;
			background: SelectedItem;
		}
	}

	:where(input:checked + .track .thumb) {
		margin-inline-start: calc(100% - var(--ui-space-4));
		background: var(--ui-color-bg);

		@media (forced-colors: active) {
			background: SelectedItemText;
		}
	}

	:where(input[aria-invalid='true'] + .track) {
		border-color: var(--ui-color-danger);
	}

	:where(input:focus-visible + .track) {
		outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
		outline-offset: var(--ui-border-width);
	}

	:where(input:disabled + .track) {
		opacity: var(--ui-opacity-disabled);
	}
</style>
