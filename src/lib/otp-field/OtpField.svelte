<!--
	A field for a one-time code, such as one sent by text message, drawn as a box per character.
	The APG has no pattern for one: it's a single native text input, implementing the WAI-ARIA
	textbox role: https://www.w3.org/TR/wai-aria-1.2/#textbox

	One input rather than one per character, as in GOV.UK's pattern for a security code
	(https://design-system.service.gov.uk/patterns/confirm-a-phone-number/): a screen reader reads
	the code as one field, `autocomplete="one-time-code"` lets the phone fill in a code it received,
	and pasting, selecting and deleting work as in any field. The input sits invisible over the
	boxes, which are hidden from assistive technology and only draw its text and selection.

	The input submits its own text under `name`, with no hidden input, so a code typed before the
	page hydrates still submits.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { fieldDescribedBy, fieldIds } from '../forms/described-by.js';
	import { restoreOnReset } from '../forms/form-reset.js';
	import {
		activeSlots,
		clickSelection,
		editCode,
		slotAt,
		type OtpFieldProps
	} from './otp-field.js';

	let {
		label,
		value = $bindable(''),
		length = 6,
		characters = 'numeric',
		name,
		form,
		required = false,
		description,
		error,
		disabled = false,
		onchange,
		oncomplete,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-describedby': consumerDescribedBy,
		oninput: consumerOninput,
		onclick: consumerOnclick,
		onpointerdown: consumerOnpointerdown,
		onmousedown: consumerOnmousedown,
		onpointermove: consumerOnpointermove,
		onlostpointercapture: consumerOnlostpointercapture,
		onselectionchange: consumerOnselectionchange,
		onfocus: consumerOnfocus,
		onblur: consumerOnblur,
		...rest
	}: OtpFieldProps = $props();

	const id = $props.id();
	const { description: descriptionId, error: errorId } = fieldIds(id);
	const initialValue = untrack(() => value);

	let inputId = $derived(idProp ?? `${id}-input`);
	let describedBy = $derived(fieldDescribedBy(id, { description, error }, consumerDescribedBy));

	let focused = $state(false);
	let selection = $state({ start: 0, end: 0 });
	let active = $derived(focused ? activeSlots(selection.start, selection.end, length) : undefined);
	let slots: HTMLElement | undefined = $state();
	/** The pointer press under way: where it began, and whether a mouse made it. */
	let press: { x: number; mouse: boolean; dragging: boolean } | undefined;

	function commit(next: string) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	function readSelection(input: HTMLInputElement) {
		selection = { start: input.selectionStart ?? 0, end: input.selectionEnd ?? 0 };
	}

	function oninput(event: ElementEvent<Event, HTMLInputElement>) {
		const input = event.currentTarget;
		const previous = value;
		const edit = editCode(previous, input.value, input.selectionStart ?? 0, characters, length);
		if (edit.value !== input.value) {
			input.value = edit.value;
			input.setSelectionRange(edit.caret, edit.caret);
		}
		readSelection(input);
		commit(edit.value);
		if (value !== previous && value.length === length) oncomplete?.(value);
	}

	const slotUnder = (x: number, boxes: HTMLElement) =>
		slotAt(
			x,
			[...boxes.children].map((slot) => slot.getBoundingClientRect())
		);

	function selectSlots(input: HTMLInputElement, from: number, to: number) {
		const { start, end } = clickSelection(from, to, input.value.length);
		input.setSelectionRange(start, end);
		readSelection(input);
	}

	function selectCode(input: HTMLInputElement) {
		input.select();
		readSelection(input);
	}

	// Pressing a box puts the caret where the box's character goes, or selects the character it
	// holds so typing replaces it, and dragging across boxes selects their characters: the
	// invisible input's own text doesn't line up with the boxes, so the browser's own caret would
	// land on the wrong one.
	function onpointerdown(event: ElementEvent<PointerEvent, HTMLInputElement>) {
		if (!event.isPrimary || event.button !== 0) return;
		const mouse = event.pointerType === 'mouse';
		press = { x: event.clientX, mouse, dragging: false };
		// Capture keeps a drag selecting past the field's edge, and ends it wherever it's released.
		if (mouse) event.currentTarget.setPointerCapture(event.pointerId);
	}

	// A mouse press selects at once, rather than once the click lands, so the ring never shows the
	// box the browser's caret would have taken first. Touch keeps the browser's own press, for its
	// long-press menu, and selects on the click.
	function onmousedown(event: ElementEvent<MouseEvent, HTMLInputElement>) {
		if (!press?.mouse || !slots) return;
		const input = event.currentTarget;
		event.preventDefault();
		input.focus();
		// A double click selects the code, the one word in the field, wherever it lands.
		if (event.detail > 1) return selectCode(input);
		press.dragging = true;
		const slot = slotUnder(press.x, slots);
		selectSlots(input, slot, slot);
	}

	function onpointermove(event: ElementEvent<PointerEvent, HTMLInputElement>) {
		if (!press?.dragging || !slots) return;
		selectSlots(event.currentTarget, slotUnder(press.x, slots), slotUnder(event.clientX, slots));
	}

	function onlostpointercapture() {
		if (press?.mouse) press = undefined;
	}

	function onclick(event: ElementEvent<MouseEvent, HTMLInputElement>) {
		const from = press;
		press = undefined;
		// A click with no pointer, from the keyboard or assistive technology, lands at the input's
		// centre rather than on a box the user chose, so it leaves the caret where the browser put it.
		if (event.detail === 0 || !from || from.mouse || !slots) return;
		const input = event.currentTarget;
		if (event.detail > 1) return selectCode(input);
		selectSlots(input, slotUnder(from.x, slots), slotUnder(event.clientX, slots));
	}

	function onfocus(event: ElementEvent<FocusEvent, HTMLInputElement>) {
		const input = event.currentTarget;
		focused = true;
		readSelection(input);
	}

	function onblur() {
		focused = false;
	}

	const restore = restoreOnReset<HTMLInputElement>((input) => {
		commit(initialValue);
		input.value = value;
	});
</script>

<div class={['otp-field', className]} {style}>
	<label for={inputId}>{label}</label>

	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}

	<div class="control">
		<div class="slots" aria-hidden="true" bind:this={slots}>
			{#each { length }, index (index)}
				{@const selected = active && index >= active.first && index <= active.last}
				<span class="slot" data-active={selected || undefined}>
					{value[index] ?? ''}
					{#if selected && index >= value.length}
						<span class="caret"></span>
					{/if}
				</span>
			{/each}
		</div>

		<input
			{...rest}
			bind:this={ref}
			id={inputId}
			type="text"
			role={undefined}
			inputmode={characters === 'numeric' ? 'numeric' : 'text'}
			autocomplete="one-time-code"
			spellcheck={false}
			placeholder={undefined}
			maxlength={undefined}
			{name}
			{value}
			{form}
			{required}
			{disabled}
			aria-describedby={describedBy}
			aria-invalid={error ? 'true' : undefined}
			oninput={composed(consumerOninput, oninput)}
			onpointerdown={composed(consumerOnpointerdown, onpointerdown)}
			onmousedown={composed(consumerOnmousedown, onmousedown)}
			onpointermove={composed(consumerOnpointermove, onpointermove)}
			onlostpointercapture={composed(consumerOnlostpointercapture, onlostpointercapture)}
			onclick={composed(consumerOnclick, onclick)}
			onselectionchange={composed(consumerOnselectionchange, (event) =>
				readSelection(event.currentTarget)
			)}
			onfocus={composed(consumerOnfocus, onfocus)}
			onblur={composed(consumerOnblur, onblur)}
			{@attach restore}
		/>
	</div>

	{#if error}
		<p id={errorId} class="error">{error}</p>
	{/if}
</div>

<style>
	:where(.otp-field) {
		display: inline-grid;
		justify-items: start;
		gap: var(--ui-space-1);
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.control) {
		position: relative;
		/* A code reads left to right, as numbers do in right-to-left scripts, so its boxes do too. */
		direction: ltr;
	}

	:where(.slots) {
		display: flex;
		gap: var(--ui-space-2);
		font-variant-numeric: tabular-nums;
	}

	:where(.slot) {
		display: grid;
		place-items: center;
		inline-size: 1lh;
		block-size: 1lh;
		padding: var(--ui-space-2);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);

		&:where([data-active]) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}
	}

	:where(.caret) {
		block-size: 1em;
		border-inline-start: var(--ui-border-width) solid currentColor;
	}

	:where(input) {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		inline-size: 100%;
		block-size: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		/* Invisible, along with its selection: the boxes draw its text. */
		opacity: 0;
		font: inherit;

		&:where(:disabled) {
			cursor: not-allowed;
		}
	}

	:where(.control:has(:disabled)) {
		opacity: var(--ui-opacity-disabled);
	}

	:where(.control:has([aria-invalid='true']) .slot) {
		border-color: var(--ui-color-danger);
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
