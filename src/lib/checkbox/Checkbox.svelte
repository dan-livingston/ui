<!--
	A control the user checks or unchecks, following the WAI-ARIA checkbox pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/

	A native checkbox takes focus, toggles with Space and a click on it or its label, and carries
	`required`. It sits invisibly over the box that draws it. Assistive technology reads its native
	checked and indeterminate states, the latter as mixed, so it takes no `aria-checked`, which ARIA
	in HTML forbids on a checkbox.

	`indeterminate` is a DOM property with no attribute, so the server can't render it: until the
	page hydrates, the box draws the mixed state from the prop, while the input reports only
	whether it's checked.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import type { CheckboxProps } from './checkbox.js';

	let {
		label,
		labelHidden = false,
		checked = $bindable(false),
		indeterminate = $bindable(false),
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
	}: CheckboxProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const { description: descriptionId, error: errorId } = fieldIds(id);

	let inputId = $derived(idProp ?? `${id}-input`);
	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	const initialChecked = untrack(() => checked);
	const initialIndeterminate = untrack(() => indeterminate);

	function commit(next: boolean) {
		if (next === checked) return;
		checked = next;
		onchange?.(next);
	}

	function onchangeInput(event: Event & { currentTarget: HTMLInputElement }) {
		commit(event.currentTarget.checked);
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		indeterminate = initialIndeterminate;
		commit(initialChecked);
		input.checked = checked;
	});
</script>

<div class={['checkbox', { 'label-hidden': labelHidden }, className]} {style}>
	<label id={labelId} class={['label', { 'visually-hidden': labelHidden }]} for={inputId}>
		{label}
	</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<span class="control">
		<input
			{...rest}
			bind:this={ref}
			bind:indeterminate
			id={inputId}
			type="checkbox"
			role={undefined}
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
		<span class={['box', { mixed: indeterminate }]}>
			<svg class="mark" viewBox="0 0 16 16" aria-hidden="true">
				<path class="check" d="M3.5 8.5l3 3 6-7" />
				<path class="dash" d="M4 8h8" />
			</svg>
		</span>
	</span>
	<input type="hidden" {name} {form} {value} disabled={disabled || !checked} />

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.checkbox) {
		display: inline-grid;
		grid-template-columns: auto 1fr;
		gap: var(--ui-space-1) var(--ui-space-2);
		color: var(--ui-color-fg);
		font: inherit;
	}

	/* The label comes first in the source, so it names the checkbox before anything describes it. */
	:where(.label) {
		grid-area: 1 / 2;
	}

	:where(.description, .error) {
		grid-column: 2;
		margin: 0;
	}

	/* Out of sight but still read, so it keeps naming the input. */
	:where(.visually-hidden) {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	:where(.description) {
		color: var(--ui-color-fg-muted);
	}

	:where(.error) {
		color: var(--ui-color-danger);
	}

	/* Centred on the label's first line, so a label that wraps keeps the box beside its start. */
	:where(.control) {
		grid-area: 1 / 1;
		align-self: start;
		position: relative;
		display: inline-grid;
		margin-block-start: calc((1lh - var(--ui-icon-size)) / 2);
	}

	/*
		With no label in sight, the root shrinks to the box. A description or error then takes the
		label's row, so the box stays centred on its first line; with neither, there's no line to centre on.
		The root holds the hidden label in place, so it scrolls with the box rather than with an ancestor.
	*/
	:where(.checkbox.label-hidden) {
		position: relative;
		grid-template-columns: auto;
	}

	:where(.label-hidden:not(:has(.description, .error)) .control) {
		margin-block-start: 0;
	}

	/* Invisible over the box, so a press anywhere on it lands on the input. */
	:where(input[type='checkbox']) {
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

	:where(.box) {
		display: grid;
		box-sizing: border-box;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-bg);
		color: var(--ui-color-bg);
	}

	:where(.mark) {
		inline-size: 100%;
		block-size: 100%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:where(.check, .dash) {
		display: none;
	}

	:where(input:checked + .box, .box.mixed) {
		border-color: var(--ui-color-accent);
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			border-color: SelectedItem;
			background: SelectedItem;
			color: SelectedItemText;
		}
	}

	:where(input:checked + .box:not(.mixed) .check, .box.mixed .dash) {
		display: inline;
	}

	:where(input[aria-invalid='true'] + .box) {
		border-color: var(--ui-color-danger);
	}

	:where(input:focus-visible + .box) {
		outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
		outline-offset: var(--ui-border-width);
	}

	:where(input:disabled + .box) {
		opacity: var(--ui-opacity-disabled);
	}
</style>
