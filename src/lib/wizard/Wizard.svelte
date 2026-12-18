<!--
	A form split into steps, filled in one at a time. The APG has no wizard pattern, nor one close;
	this follows the W3C WAI tutorial on multi-page forms, with each step a WAI-ARIA group:
	https://www.w3.org/WAI/tutorials/forms/multi-page/ https://www.w3.org/TR/wai-aria-1.2/#group
	An ordered list shows every step, marking the current one with aria-current="step". Each step's
	fields sit in a fieldset named by the step's heading, which takes focus whenever the user changes
	step, so a screen reader reads where they arrived.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import '../visually-hidden/visually-hidden.css';
	import { tick } from 'svelte';
	import Button from '../button/Button.svelte';
	import { selectedIndex } from '../list-navigation/list-navigation.js';
	import { nextMove, type WizardProps } from './wizard.js';

	let {
		steps,
		value = $bindable(),
		headingLevel = 2,
		previousLabel,
		nextLabel,
		finishLabel,
		stepLabel,
		completedLabel,
		panel,
		onchange,
		class: className,
		ref = $bindable(),
		...rest
	}: WizardProps = $props();

	let current = $derived(selectedIndex(steps, value));
	let last = $derived(current === steps.length - 1);

	const fieldset = (index: number) =>
		ref!.querySelectorAll<HTMLFieldSetElement>(':scope > fieldset')[index];

	const invalidFields = (index: number) =>
		([...fieldset(index).elements] as HTMLInputElement[]).filter(
			(field) => field.willValidate && !field.validity.valid
		);

	async function show(index: number) {
		if (index !== current) {
			value = steps[index].value;
			onchange?.(value);
		}
		await tick();
	}

	async function go(index: number) {
		await show(index);
		fieldset(index).querySelector<HTMLElement>(':scope > legend > :first-child')!.focus();
	}

	/**
	 * Shows the browser's message on the first invalid field and focuses it, as a form's submit
	 * does, and fires `invalid` on the rest, so a control showing its own error (Select's) shows it.
	 */
	function report([first, ...others]: HTMLInputElement[]) {
		first.focus();
		first.reportValidity();
		for (const field of others) field.checkValidity();
	}

	// Next is a submit button, so Enter in a field presses it, as it would a form's. Before the last
	// step it moves on rather than submitting; on the last it submits once every step is valid. A
	// cancelled click skips the browser's own validation, which would stop at a field in a hidden
	// step without saying why.
	async function next(event: MouseEvent) {
		const move = nextMove(current, steps.length, (index) => invalidFields(index).length > 0);
		if (move.kind === 'submit') return;
		event.preventDefault();
		if (move.kind === 'go') {
			await go(move.index);
			return;
		}
		await show(move.index);
		report(invalidFields(move.index));
	}
</script>

{#snippet check()}
	<svg class="check" viewBox="0 0 16 16" aria-hidden="true">
		<path d="M3.5 8.5l3 3 6-7" />
	</svg>
{/snippet}

<div {...rest} bind:this={ref} class={['wizard', className]}>
	<ol class="steps">
		{#each steps as step, index (step.value)}
			<!-- Completed means before the current step, not valid: validity is browser state the first
				render can't know, and Finish checks every step anyway. Going back makes later steps
				upcoming again, so Next checks each one on the way forward. -->
			<li
				class={['step', { completed: index < current }]}
				aria-current={index === current ? 'step' : undefined}
			>
				{#if index < current}
					<button type="button" class="step-button" onclick={() => go(index)}>
						<span class="marker">{@render check()}</span>
						<span class="step-label">{step.label}</span>
						<span data-ui-visually-hidden>{completedLabel}</span>
					</button>
				{:else}
					<span class="marker" aria-hidden="true">{index + 1}</span>
					<span class="step-label">{step.label}</span>
				{/if}
			</li>
		{/each}
	</ol>

	{#each steps as step, index (step.value)}
		<fieldset class="panel" hidden={index !== current}>
			<legend class="legend">
				<!-- Focused by script when the step changes, never by Tab, so screen readers read it. -->
				<svelte:element this={`h${headingLevel}`} class="heading" tabindex="-1">
					{step.label}
					<span data-ui-visually-hidden>{stepLabel(index + 1, steps.length)}</span>
				</svelte:element>
			</legend>
			{@render panel(step)}
		</fieldset>
	{/each}

	<div class="actions">
		<span class="previous">
			{#if current > 0}
				<Button onclick={() => go(current - 1)}>{previousLabel}</Button>
			{/if}
		</span>
		<Button type="submit" onclick={next}>{last ? finishLabel : nextLabel}</Button>
	</div>
</div>

<style>
	:where(.wizard) {
		display: grid;
		gap: var(--ui-space-4);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.steps) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2) var(--ui-space-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where(.step, .step-button) {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		color: var(--ui-color-fg-muted);
	}

	:where(.step[aria-current='step']) {
		color: var(--ui-color-fg);
		font-weight: var(--ui-font-weight-heading);
	}

	/* Holds the hidden completed label, so it scrolls with the button. */
	:where(.step-button) {
		position: relative;
		margin: 0;
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-1) var(--ui-space-2);
		border: none;
		border-radius: var(--ui-radius-md);
		background: transparent;
		color: var(--ui-color-fg);
		font: inherit;
		cursor: pointer;

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: 0;
		}
	}

	:where(.marker) {
		display: grid;
		flex: none;
		place-items: center;
		box-sizing: border-box;
		inline-size: 1.75em;
		block-size: 1.75em;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: 50%;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	:where(.completed .marker) {
		border-color: var(--ui-color-accent);
		color: var(--ui-color-accent);
	}

	:where(.step[aria-current='step'] .marker) {
		border-color: var(--ui-color-accent);
		background: var(--ui-color-accent);
		color: var(--ui-color-bg);

		@media (forced-colors: active) {
			border-color: SelectedItem;
			background: SelectedItem;
			color: SelectedItemText;
		}
	}

	:where(.check) {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:where(.panel) {
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: none;

		/* Only while shown: a display of its own would override the hidden attribute. */
		&:where(:not([hidden])) {
			display: grid;
			gap: var(--ui-space-3);
		}
	}

	:where(.legend) {
		margin-block-end: var(--ui-space-3);
		padding: 0;
	}

	/* Holds the hidden step count, so it scrolls with the heading. */
	:where(.heading) {
		position: relative;
		margin: 0;
		font-size: var(--ui-font-size-heading);
		font-weight: var(--ui-font-weight-heading);
		line-height: var(--ui-line-height-heading);

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-focus-ring-width);
		}
	}

	:where(.actions) {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--ui-space-2);
	}
</style>
