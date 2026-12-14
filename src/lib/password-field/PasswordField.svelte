<!--
	A single-line field the user types a password into. The APG has no pattern for one: it's a native
	password input, which has no role of its own, beside a toggle button that shows the password,
	following the button pattern's toggle button: https://www.w3.org/WAI/ARIA/apg/patterns/button/

	Its label names it, and its description and error describe it. The toggle button keeps one name
	and reports whether the password shows through `aria-pressed`, and it stays in the tab order,
	since no key in the field stands in for it. Enter submits the form, as in a native input.

	While the password shows, the input is a text input that the browser doesn't spell-check,
	capitalize or correct, so the password isn't changed or sent to a spelling service. Submitting
	the form hides it before the browser reads the form, so a password manager still sees a password
	field and offers to save it. Resetting the form hides it too, along with restoring the value.

	The input submits its own text under `name`, with no hidden input, so text typed before the
	page hydrates still submits, password managers see the name, and the password never lands in a
	hidden input's `value` attribute.
-->
<script lang="ts">
	import { flushSync, untrack } from 'svelte';
	import '../styles/tokens.css';
	import '../icon-button/icon-button.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { onFormEvent } from '../forms/form-event.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import type { PasswordFieldProps } from './password-field.js';

	let {
		label,
		value = $bindable(''),
		visible = $bindable(false),
		showLabel,
		autocomplete = 'current-password',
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
	}: PasswordFieldProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	function commit(next: string) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function oninput(event: ElementEvent<Event, HTMLInputElement>) {
		commit(event.currentTarget.value);
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		input.value = value;
		visible = false;
	});

	// The form's own listeners run after this one, so the input is a password input when they read it.
	const hideOnSubmit = onFormEvent<HTMLInputElement>('submit', () => {
		if (!visible) return;
		visible = false;
		flushSync();
	});
</script>

<div class={['password-field', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class={['control', { disabled, toggleable: showLabel }]}>
		<input
			{...rest}
			bind:this={ref}
			id={inputId}
			type={visible ? 'text' : 'password'}
			role={undefined}
			{name}
			{value}
			{form}
			{required}
			{disabled}
			{autocomplete}
			spellcheck="false"
			autocapitalize="none"
			autocorrect="off"
			aria-describedby={describedBy}
			aria-invalid={error ? 'true' : undefined}
			oninput={composed(consumerOninput, oninput)}
			{@attach restore}
			{@attach hideOnSubmit}
		/>
		{#if showLabel}
			<button
				type="button"
				class="toggle"
				data-ui-icon-button
				aria-label={showLabel}
				aria-pressed={visible}
				aria-controls={inputId}
				{disabled}
				onclick={() => (visible = !visible)}
			>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					{#if visible}
						<path
							d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8s-2.5 4.5-6.5 4.5S1.5 8 1.5 8zM10 8a2 2 0 1 1-4 0a2 2 0 1 1 4 0M2 2l12 12"
						/>
					{:else}
						<path
							d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8s-2.5 4.5-6.5 4.5S1.5 8 1.5 8zM10 8a2 2 0 1 1-4 0a2 2 0 1 1 4 0"
						/>
					{/if}
				</svg>
			</button>
		{/if}
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.password-field) {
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
			cursor: inherit;
		}

		&:where([aria-invalid='true']) {
			border-color: var(--ui-color-danger);
		}
	}

	/* Room for the toggle button, so the text never runs under it. */
	:where(.toggleable) :where(input) {
		padding-inline-end: calc(var(--ui-space-1) * 3 + var(--ui-icon-size));

		/*
			Edge draws a reveal button of its own in a password input, which works only with a mouse and
			doesn't move the toggle's aria-pressed, so it goes while the toggle shows.
		*/
		&::-ms-reveal {
			display: none;
		}
	}

	:where(.toggle) {
		position: absolute;
		inset-block: 0;
		inset-inline-end: var(--ui-space-1);
		margin-block: auto;
		block-size: fit-content;
		color: var(--ui-color-fg-muted);

		&:where(:disabled) {
			cursor: inherit;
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
