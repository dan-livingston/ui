<!--
	A modal dialog, following the WAI-ARIA dialog (modal) pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
	A native <dialog> opened with showModal() makes the rest of the page inert, moves focus inside,
	closes on Escape and returns focus to where it was. Tab is moved here, so it cycles within the
	dialog rather than leaving for the browser's own controls.
-->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { describedBy } from '../forms/described-by.js';
	import { nextTabStop, tabOrder, type DialogProps, type FocusPosition } from './dialog.js';

	let {
		heading,
		children,
		description,
		closeLabel,
		open = $bindable(false),
		onopenchange,
		class: className,
		ref = $bindable(),
		'aria-describedby': consumerDescribedBy,
		onclose: consumerOnclose,
		onkeydown: consumerOnkeydown,
		...rest
	}: DialogProps = $props();

	const id = $props.id();
	const headingId = `${id}-heading`;
	const descriptionId = `${id}-description`;

	const tabbableSelector =
		'a[href], area[href], button, input, select, textarea, iframe, summary, audio[controls], video[controls], [tabindex], [contenteditable]';

	// Its own handle on the element: `ref` follows whatever the parent passes, undefined included.
	let dialog = $state<HTMLDialogElement>();
	const own: Attachment<HTMLDialogElement> = (node) => {
		dialog = node;
	};

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	// Closes the element before reporting, so focus the consumer moves in onopenchange stays put
	// rather than giving way to the browser returning it to the opener.
	function close() {
		open = false;
		dialog?.close();
		onopenchange?.(false);
	}

	// Escape and a form with method="dialog" close the dialog natively. The close event comes a task
	// later, so a dialog closed by its own prop, or opened again since, is already in step.
	function closed() {
		if (open && !dialog?.open) close();
	}

	// Without a tabindex attribute, everything the selector matches is in the tab order, though the
	// tabIndex property can say -1: for an editable region, as the HTML spec has it, and in WebKit for
	// <video controls>.
	const inTabOrder = (element: HTMLElement) =>
		!element.hasAttribute('tabindex') || element.tabIndex >= 0;

	function tabStops(root: HTMLDialogElement) {
		const candidates = [...root.querySelectorAll<HTMLElement>(tabbableSelector)]
			.filter(
				(element) =>
					inTabOrder(element) &&
					!element.matches(':disabled') &&
					!element.closest('[inert]') &&
					element.checkVisibility({ visibilityProperty: true })
			)
			.map((element) => {
				const radio = element instanceof HTMLInputElement && element.type === 'radio';
				return {
					element,
					tabIndex: element.tabIndex,
					radioGroup: radio && element.name ? element.name : undefined,
					checked: radio && element.checked
				};
			});
		return tabOrder(candidates).map(({ element }) => element);
	}

	/** Where focus sits among the tab stops; off them, as on the dialog itself, by document position. */
	function positionOf(focused: Node, stops: HTMLElement[]): FocusPosition {
		const index = stops.indexOf(focused as HTMLElement);
		if (index >= 0) return { before: index, after: stops.length - 1 - index };
		const after = stops.filter((stop) =>
			Boolean(focused.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING)
		).length;
		return { before: stops.length - after, after };
	}

	function wrapTab(event: ElementEvent<KeyboardEvent, HTMLDialogElement>) {
		if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
		const stops = tabStops(event.currentTarget);
		const position = positionOf(event.target as Node, stops);
		const target = nextTabStop(position, stops.length, event.shiftKey);
		event.preventDefault();
		if (target !== null) stops[target].focus();
	}
</script>

<dialog
	{...rest}
	bind:this={ref}
	{@attach own}
	class={['dialog', className]}
	role={undefined}
	aria-modal="true"
	aria-labelledby={headingId}
	aria-describedby={describedBy(description && descriptionId, consumerDescribedBy)}
	onclose={composed(consumerOnclose, closed)}
	onkeydown={composed(consumerOnkeydown, wrapTab)}
>
	<h2 id={headingId} class={['heading', closeLabel && 'beside-close']}>{@render heading()}</h2>
	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}
	<div class="content">{@render children()}</div>
	{#if closeLabel}
		<button type="button" class="close" aria-label={closeLabel} onclick={close}>
			<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
		</button>
	{/if}
</dialog>

<style>
	:where(.dialog) {
		box-sizing: border-box;
		inline-size: 32rem;
		max-inline-size: calc(100% - 2 * var(--ui-space-4));
		max-block-size: calc(100% - 2 * var(--ui-space-4));
		padding: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;

		/* Nested, so Svelte scopes it inside :where(). It inherits from the dialog, token overrides included. */
		&::backdrop {
			background: var(--ui-color-backdrop);
		}
	}

	:where(.heading) {
		margin: 0;
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.4;
	}

	:where(.beside-close) {
		padding-inline-end: calc(var(--ui-icon-size) + 2 * var(--ui-space-2));
	}

	:where(.description) {
		margin-block: var(--ui-space-1) 0;
		color: var(--ui-color-fg-muted);
	}

	:where(.content) {
		margin-block-start: var(--ui-space-4);
	}

	:where(.close) {
		position: absolute;
		inset-block-start: var(--ui-space-3);
		inset-inline-end: var(--ui-space-3);
		display: grid;
		padding: var(--ui-space-1);
		border: none;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: 0;
		}

		& :where(svg) {
			inline-size: var(--ui-icon-size);
			block-size: var(--ui-icon-size);
			fill: none;
			stroke: currentColor;
			stroke-width: 1.5;
		}
	}
</style>
