<!--
	A button that opens a non-modal dialog beside it. The APG has no popover pattern: the button
	follows the disclosure pattern, https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
	and the popup is a non-modal dialog, https://www.w3.org/TR/wai-aria-1.2/#dialog
	A click, Enter or Space opens it, moving focus to its first tab stop, or to the popover itself
	when it has none. Escape and its close button close it, returning focus to the button; it also
	closes when focus leaves it or the pointer presses outside it, leaving focus where it went. The
	rest of the page stays usable, and Tab moves through the popover as if it followed the button.
-->
<script lang="ts">
	import { flushSync } from 'svelte';
	import '../styles/tokens.css';
	import '../icon-button/icon-button.css';
	import Button from '../button/Button.svelte';
	import { composed } from '../events/composed.js';
	import { focusedIn } from '../focus/focusable.js';
	import { tabStops } from '../focus/tab-stops.js';
	import { createPopup } from '../popup/create-popup.js';
	import type { PopoverProps } from './popover.js';

	let {
		trigger,
		children,
		heading,
		closeLabel,
		open = $bindable(false),
		onopenchange,
		disabled = false,
		side = 'bottom',
		align = 'start',
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		'aria-labelledby': consumerLabelledBy,
		onmousedown: consumerOnmousedown,
		onclick: consumerOnclick,
		onkeydown: consumerOnkeydown,
		...rest
	}: PopoverProps = $props();

	const id = $props.id();
	const popup = createPopup(id);
	const panelId = `${id}-popover`;
	const headingId = `${id}-heading`;

	let buttonId = $derived(idProp ?? `${id}-button`);
	// Naming the panel after the button would skip a consumer's aria-labelledby on it: a name reached
	// through aria-labelledby ignores the referenced element's own, so the panel follows it directly.
	let panelLabelledBy = $derived(heading ? headingId : (consumerLabelledBy ?? buttonId));
	let target = $derived(popup.target({ open, side, align }));

	let root: HTMLDivElement | undefined = $state();
	let panel: HTMLDivElement | undefined = $state();
	// Its own handle on the button: `ref` follows whatever the parent passes.
	let button: HTMLButtonElement | null | undefined = $state();

	function report(next: boolean) {
		if (next === open) return;
		open = next;
		onopenchange?.(next);
	}

	function show() {
		report(true);
		// Shows the popover now, so its tab stops are visible to find and focus.
		flushSync();
		if (!panel) return;
		const [first] = tabStops(panel);
		(first ?? panel).focus();
	}

	function close() {
		report(false);
		// Hides the popover before Tab's default action runs: Firefox sends that Tab to the body when
		// the popover it leaves hides afterwards, as MenuButton's menu does.
		flushSync();
	}

	// However it closes, focus left inside the popover would be lost to the body as it hides, so it
	// returns to the button first. Focus that already left, for the page or a click outside, stays.
	$effect.pre(() => {
		if (open || !panel || !button) return;
		if (focusedIn(panel)) button.focus();
	});

	// Safari on macOS doesn't focus a button it presses, so the press would move focus from the open
	// popover to the body, closing it, and the click would open it again. Keeping focus in the
	// popover lets the click close it: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus
	function onmousedown(event: MouseEvent) {
		if (open) event.preventDefault();
	}

	function onclick() {
		if (open) close();
		else show();
	}

	// The panel's handler sees Escape after any widget inside it, which prevents its default once it
	// has closed a level of its own, such as a listbox or a nested popover.
	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !open || event.defaultPrevented) return;
		// Keeps a modal dialog around the popover from closing with it.
		event.preventDefault();
		close();
	}

	function onfocusout(event: FocusEvent) {
		if (!root || root.contains(event.relatedTarget as Node | null)) return;
		// Focus moving within the page has already left by now. Focus that's still inside is the
		// window losing focus, as on switching apps, which comes back to the same place.
		if (focusedIn(root)) return;
		close();
	}

	// Focus that never entered, as when `open` is set from outside, has no focusout to close it.
	function onpointerdown(event: PointerEvent) {
		if (!open || !root || focusedIn(root)) return;
		if (!event.composedPath().includes(root)) close();
	}
</script>

<svelte:document {onpointerdown} />

<div bind:this={root} class={['popover', className]} {style} {onfocusout}>
	<Button
		{...rest}
		bind:ref={() => ref, (element) => (ref = button = element)}
		id={buttonId}
		aria-labelledby={consumerLabelledBy}
		type="button"
		aria-haspopup="dialog"
		aria-expanded={open}
		aria-controls={panelId}
		{disabled}
		{...popup.anchor}
		onmousedown={composed(consumerOnmousedown, onmousedown)}
		onclick={composed(consumerOnclick, onclick)}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
	>
		{@render trigger()}
	</Button>
	<div
		bind:this={panel}
		id={panelId}
		class="panel"
		role="dialog"
		aria-labelledby={panelLabelledBy}
		tabindex="-1"
		{...target}
		{onkeydown}
	>
		{#if heading}
			<h2 id={headingId} class={['heading', closeLabel && 'beside-close']}>{@render heading()}</h2>
		{/if}
		<div class={['content', !heading && closeLabel && 'beside-close']}>{@render children()}</div>
		{#if closeLabel}
			<button
				type="button"
				class="close"
				data-ui-icon-button
				aria-label={closeLabel}
				onclick={close}
			>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
			</button>
		{/if}
	</div>
</div>

<style>
	/* A grid stretches the button across a root the consumer sizes. */
	:where(.popover) {
		display: inline-grid;
	}

	:where(.panel) {
		box-sizing: border-box;
		/* The area beside a centered button is only as wide as the button; content may overflow it. */
		inline-size: max-content;
		max-inline-size: min(var(--popover-max-inline-size, 20rem), 100vi - 2 * var(--ui-space-4));
		/* The area on its side of the button, so tall content scrolls in place of leaving the viewport. */
		max-block-size: 100%;
		overflow: auto;
		padding: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}
	}

	:where(.heading) {
		margin: 0;
		margin-block-end: var(--ui-space-2);
		font-size: var(--ui-font-size-heading);
		font-weight: var(--ui-font-weight-heading);
		line-height: var(--ui-line-height-heading);
	}

	:where(.beside-close) {
		padding-inline-end: calc(var(--ui-icon-size) + 2 * var(--ui-space-1));
	}

	:where(.close) {
		position: absolute;
		inset-block-start: var(--ui-space-2);
		inset-inline-end: var(--ui-space-2);
	}
</style>
