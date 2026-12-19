<!--
	A set of options of which one is checked at a time, following the WAI-ARIA radio group pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/radio/

	The radios are elements with the radio role and a roving tabindex, as in the pattern's example,
	rather than native radio inputs: those group only by a shared `name`, which would also submit.
	The group is one tab stop, at the checked radio or, with none checked, the first enabled one.
	The arrows check the radio they move to, wrapping around the ends and skipping disabled radios,
	and Space checks the focused one. Enter submits the form, as from a native radio.

	The field's description and error describe each radio rather than the group, as screen readers
	don't read a group's description when focus enters one of its radios.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import HiddenConstraint from '../forms/HiddenConstraint.svelte';
	import { describedBy as joinIds, fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import { focusForKey } from '../list-navigation/focus-for-key.js';
	import { selectedIndex } from '../list-navigation/list-navigation.js';
	import {
		checkedValue,
		radioIndex,
		type RadioGroupOption,
		type RadioGroupProps
	} from './radio-group.js';

	let {
		label,
		options,
		value = $bindable(),
		orientation = 'vertical',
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
		...rest
	}: RadioGroupProps = $props();

	const id = $props.id();
	const labelId = `${id}-label`;
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);
	const radios = '[role="radio"]';
	const optionDescriptionId = (index: number) => `${id}-option-${index}-description`;

	let groupId = $derived(idProp ?? `${id}-group`);
	/** The browser's message for a failed `required`, set when a submit or check finds it. */
	let constraintMessage: string | undefined = $state();
	let shownError = $derived(error || constraintMessage);
	let labelledBy = $derived(joinIds(labelId, consumerLabelledby));
	let describedBy = $derived(
		fieldDescribedBy(id, { description, error: shownError }, consumerDescribedBy)
	);
	let formAnchor: HTMLInputElement | undefined = $state();
	let checked = $derived(checkedValue(options, value));
	let tabStop = $derived(disabled ? -1 : selectedIndex(options, checked));

	function commit(next: string | undefined) {
		if (next !== undefined) constraintMessage = undefined;
		if (next === checked) return;
		value = next;
		onchange?.(next);
	}

	function check(option: RadioGroupOption) {
		if (!disabled && !option.disabled) commit(option.value);
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		if (disabled) return;
		if (event.key === 'Enter') {
			// Only from a radio: Enter on content an option snippet makes focusable belongs to it.
			if ((event.target as Element).matches(radios)) formAnchor?.form?.requestSubmit();
			return;
		}
		const { direction } = getComputedStyle(event.currentTarget);
		// Space checks the radio it's pressed on, which keeps focus. On content an option snippet
		// makes focusable, such as a link, it belongs to that content, as does any key.
		const to = focusForKey(event, radios, (from, key) =>
			key === ' ' ? from : radioIndex(options, from, key, direction)
		);
		if (to !== undefined) check(options[to]);
	}

	function focusTabStop() {
		ref?.querySelectorAll<HTMLElement>(radios)[tabStop]?.focus();
	}

	// The group isn't a form control, so this input, which submits nothing, follows the form for it.
	const restore = restoreOnReset<HTMLInputElement>(() => {
		constraintMessage = undefined;
		// What the group showed at mount: a value that names no option checked nothing.
		commit(checkedValue(options, initialValue));
	});
</script>

<div class={['radio-group', className]} {style}>
	<div id={labelId} class="label">{label}</div>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control">
		<div
			{...rest}
			bind:this={ref}
			id={groupId}
			role="radiogroup"
			aria-labelledby={labelledBy}
			aria-orientation={orientation}
			aria-disabled={disabled ? 'true' : undefined}
			aria-invalid={shownError ? 'true' : undefined}
			aria-required={required ? 'true' : undefined}
			onkeydown={composed(consumerOnkeydown, onkeydown)}
		>
			{#each options as option, index (option.value)}
				<div class="option">
					<!-- The group handles the keys for every radio, as the pattern's roving tabindex needs. -->
					<!-- svelte-ignore a11y_click_events_have_key_events -->
					<div
						role="radio"
						aria-checked={option.value === checked}
						aria-disabled={disabled || option.disabled ? 'true' : undefined}
						aria-describedby={joinIds(
							option.description && optionDescriptionId(index),
							describedBy
						)}
						tabindex={index === tabStop ? 0 : option.disabled || disabled ? undefined : -1}
						onclick={() => check(option)}
					>
						<span class="circle" aria-hidden="true">
							<svg class="dot" viewBox="0 0 16 16">
								<circle cx="8" cy="8" r="4" />
							</svg>
						</span>
						<span class="content">
							{#if optionSnippet}
								{@render optionSnippet(option)}
							{:else}
								{option.label}
							{/if}
						</span>
					</div>
					<!-- Outside the radio, so it describes the radio rather than joining its name. -->
					{#if option.description}
						<p id={optionDescriptionId(index)} class="option-description">
							{option.description}
						</p>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Like a native radio group, it submits nothing while no radio is checked. -->
		<input
			type="hidden"
			{name}
			{form}
			value={checked ?? ''}
			disabled={disabled || checked === undefined}
		/>
		<input bind:this={formAnchor} type="hidden" {form} disabled {@attach restore} />
		{#if required}
			<HiddenConstraint
				value={checked === undefined ? '' : 'checked'}
				{form}
				{disabled}
				focus={focusTabStop}
				onmessage={(message: string) => (constraintMessage = message)}
			/>
		{/if}
	</div>

	{#if shownError}
		<p id={errorId} class="error">{shownError}</p>
	{/if}
</div>

<style>
	:where(.radio-group) {
		display: inline-grid;
		gap: var(--ui-space-1);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
		display: grid;
	}

	:where([role='radiogroup']) {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);

		/*
			Each radio as wide as its option, not the group, so its focus ring and click area hug it in a
			group stretched across a form row, such as a FieldGroup's.
		*/
		&:where([aria-orientation='vertical']) {
			align-items: start;
		}

		&:where([aria-orientation='horizontal']) {
			flex-direction: row;
			flex-wrap: wrap;
			column-gap: var(--ui-space-4);
		}
	}

	:where([role='radio']) {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
		cursor: pointer;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where([aria-disabled='true']) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.option-description) {
		margin: 0;
		margin-inline-start: calc(var(--ui-icon-size) + var(--ui-space-2));
		color: var(--ui-color-fg-muted);
	}

	/* Centred on the label's first line, so a label that wraps keeps the circle beside its start. */
	:where(.circle) {
		display: grid;
		box-sizing: border-box;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		margin-block-start: calc((1lh - var(--ui-icon-size)) / 2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: 50%;
		background: var(--ui-color-bg);
		color: var(--ui-color-accent);
	}

	:where(.dot) {
		inline-size: 100%;
		block-size: 100%;
		fill: currentColor;
		visibility: hidden;
	}

	:where([aria-checked='true'] > .circle) {
		border-color: var(--ui-color-accent);
	}

	:where([aria-checked='true'] .dot) {
		visibility: visible;
	}

	:where([aria-invalid='true'] .circle) {
		border-color: var(--ui-color-danger);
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
