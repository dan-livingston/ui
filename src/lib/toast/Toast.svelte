<!--
	Brief status messages in a named region at the edge of the viewport. The WAI-ARIA APG has no
	toast pattern; this follows its alert pattern's advice to announce without moving focus, but
	as a polite live region, since a toast must not interrupt:
	https://www.w3.org/WAI/ARIA/apg/patterns/alert/
	Toasts that dismiss themselves wait while the pointer or focus is in the region or the page is
	hidden, so everyone has the time they need to read and act on them (WCAG 2.2.1). F8 moves focus
	to the toasts, as in Radix, and Escape dismisses the focused one.
-->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import '../styles/tokens.css';
	import '../icon-button/icon-button.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusableElements, focusedIn, focusLeft } from '../focus/focusable.js';
	import { childIndexOf } from '../list-navigation/focus-for-key.js';
	import { toastTimers, type ToastItem, type ToastProps } from './toast.js';

	let {
		label,
		toasts = $bindable([]),
		duration = 5000,
		dismissLabel,
		toast: toastSnippet,
		ondismiss,
		class: className,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		onfocusin: consumerOnfocusin,
		onfocusout: consumerOnfocusout,
		onpointerenter: consumerOnpointerenter,
		onpointerleave: consumerOnpointerleave,
		...rest
	}: ToastProps = $props();

	let list: HTMLOListElement | undefined = $state();
	let hovered = $state(false);
	let focusWithin = $state(false);
	let pageHidden = $state(false);
	let paused = $derived(hovered || focusWithin || pageHidden);

	// Where focus was before it entered the region, to return it there once the toasts are gone.
	let focusOrigin: HTMLElement | null = null;
	let refocusing = false;
	const timers = toastTimers((item) => dismiss(item));

	$effect(() => timers.sync(toasts, duration));
	$effect(() => timers.setPaused(paused));
	$effect(() => () => timers.cancel());

	// The toast holding focus as `toasts` changes, whoever changes it, so focus can move on if it goes.
	let focusedToast: { element: Element; neighbours: Element[] } | undefined;

	$effect.pre(() => {
		void toasts.length;
		const element = list && [...list.children].find((child) => focusedIn(child));
		focusedToast = element && {
			element,
			neighbours: [element.nextElementSibling, element.previousElementSibling].filter(
				(neighbour) => neighbour !== null
			)
		};
	});

	$effect(() => {
		void toasts.length;
		const removed = focusedToast && !focusedToast.element.isConnected;
		const neighbour = focusedToast?.neighbours.find((element) => element.isConnected);
		focusedToast = undefined;
		if (removed || (list && focusedIn(list) === list && toasts.length === 0)) refocus(neighbour);
	});

	const showRegion: Attachment<HTMLDivElement> = (region) => {
		pageHidden = document.hidden;
		region.showPopover();
		return () => {
			if (region.matches(':popover-open')) region.hidePopover();
		};
	};

	const toastIndexOf = (target: EventTarget | null) => (list ? childIndexOf(list, target) : -1);

	function dismiss(item: ToastItem) {
		const index = toasts.findIndex((shown) => shown.id === item.id);
		if (index === -1) return;
		toasts = toasts.toSpliced(index, 1);
		ondismiss?.(item);
	}

	/** Moves focus on from a toast that's gone: to `neighbour`, the list, or where it came from. */
	function refocus(neighbour: Element | undefined) {
		const next =
			(neighbour && focusableElements(neighbour)[0]) ??
			(toasts.length > 0 ? list : focusOrigin?.isConnected ? focusOrigin : undefined);
		refocusing = true;
		next?.focus();
		refocusing = false;
		// Under the HTML spec's focus fixup, removing the focused element fires no focusout, though
		// Chromium fires one, so this can't wait for the event.
		focusWithin = ref ? focusedIn(ref) !== undefined : false;
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		if (event.key !== 'Escape') return;
		// On the list itself, as F8 leaves focus, Escape dismisses the newest toast, so that takes
		// no Tab to its dismiss button.
		const onList = event.target === list;
		const index = onList ? toasts.length - 1 : toastIndexOf(event.target);
		if (index === -1) return;
		event.preventDefault();
		dismiss(toasts[index]);
	}

	function ondocumentkeydown(event: KeyboardEvent) {
		if (event.key !== 'F8' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
			return;
		if (toasts.length === 0 || event.defaultPrevented) return;
		event.preventDefault();
		list?.focus();
	}

	function onfocusin(event: ElementEvent<FocusEvent, HTMLDivElement>) {
		const from = event.relatedTarget;
		// Focus moved on by `refocus` comes from a removed toast, so it has no `relatedTarget`.
		if (!refocusing && !event.currentTarget.contains(from as Node | null))
			focusOrigin = from instanceof HTMLElement ? from : null;
		focusWithin = true;
	}

	function onfocusout(event: ElementEvent<FocusEvent, HTMLDivElement>) {
		if (focusLeft(event, event.currentTarget)) focusWithin = false;
	}
</script>

<svelte:document
	onkeydown={ondocumentkeydown}
	onvisibilitychange={() => (pageHidden = document.hidden)}
/>

<div
	{...rest}
	bind:this={ref}
	{@attach showRegion}
	class={['toast-region', className]}
	role="region"
	popover="manual"
	aria-label={label}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onfocusin={composed(consumerOnfocusin, onfocusin)}
	onfocusout={composed(consumerOnfocusout, onfocusout)}
	onpointerenter={composed(consumerOnpointerenter, () => (hovered = true))}
	onpointerleave={composed(consumerOnpointerleave, () => (hovered = false))}
>
	<!-- Always rendered, so it's already a live region when a toast arrives: screen readers announce content added to one more reliably than a new one. -->
	<ol bind:this={list} aria-live="polite" tabindex="-1">
		{#each toasts as item (item.id)}
			{@const variant = item.variant ?? 'neutral'}
			<li class="toast" data-variant={variant}>
				<!-- Beside the edge's color, so color isn't a tone's only cue (WCAG 1.4.1). -->
				{#if variant === 'success'}
					<svg class="tone" viewBox="0 0 16 16" aria-hidden="true">
						<circle cx="8" cy="8" r="6.25" /><path d="M5.25 8.25l1.75 1.75 3.75-4" />
					</svg>
				{:else if variant === 'warning'}
					<svg class="tone" viewBox="0 0 16 16" aria-hidden="true">
						<path d="M8 2l6.5 11.5h-13z" /><path d="M8 6.5v3M8 11.5v.01" />
					</svg>
				{:else if variant === 'danger'}
					<svg class="tone" viewBox="0 0 16 16" aria-hidden="true">
						<circle cx="8" cy="8" r="6.25" /><path d="M8 4.75v4M8 11.25v.01" />
					</svg>
				{/if}
				<div class="message">
					{#if toastSnippet}
						{@render toastSnippet(item, () => dismiss(item))}
					{:else}
						{item.message}
					{/if}
				</div>
				<button
					type="button"
					class="dismiss"
					data-ui-icon-button
					aria-label={dismissLabel}
					onclick={() => dismiss(item)}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
				</button>
			</li>
		{/each}
	</ol>
</div>

<style>
	/* Replaces the popover's own placement and look, pinning the region to the viewport's end corner. */
	:where(.toast-region) {
		position: fixed;
		inset: auto;
		inset-block-end: var(--ui-space-4);
		inset-inline-end: var(--ui-space-4);
		box-sizing: border-box;
		inline-size: 24rem;
		max-inline-size: calc(100% - 2 * var(--ui-space-4));
		margin: 0;
		padding: 0;
		border: none;
		overflow: visible;
		background: transparent;
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(ol) {
		display: grid;
		gap: var(--ui-space-2);
		margin: 0;
		padding: 0;
		list-style: none;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-focus-ring-width);
		}
	}

	:where(.toast) {
		display: flex;
		align-items: start;
		gap: var(--ui-space-2);
		padding-block: var(--ui-space-3);
		padding-inline: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);

		@media (forced-colors: active) {
			border-color: CanvasText;
		}

		@media (prefers-reduced-motion: no-preference) {
			transition: opacity 150ms;

			@starting-style {
				opacity: 0;
			}
		}
	}

	/*
		A tone's edge is thicker than the border, taking from the padding what it adds, so a toned
		toast's content lines up with a neutral one's.
	*/
	:where(.toast:not([data-variant='neutral'])) {
		border-inline-start: calc(4 * var(--ui-border-width)) solid var(--toast-tone);
		padding-inline-start: calc(var(--ui-space-4) - 3 * var(--ui-border-width));

		@media (forced-colors: active) {
			border-inline-start-color: CanvasText;
		}
	}

	:where(.toast[data-variant='success']) {
		--toast-tone: var(--ui-color-success);
	}

	:where(.toast[data-variant='warning']) {
		--toast-tone: var(--ui-color-warning);
	}

	:where(.toast[data-variant='danger']) {
		--toast-tone: var(--ui-color-danger);
	}

	:where(.tone) {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		/* Centres the icon on the message's first line. */
		margin-block: calc((1lh - var(--ui-icon-size)) / 2);
		fill: none;
		stroke: var(--toast-tone);
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;

		@media (forced-colors: active) {
			stroke: CanvasText;
		}
	}

	:where(.message) {
		flex: 1;
		min-inline-size: 0;
		overflow-wrap: anywhere;
	}

	:where(.dismiss) {
		flex: none;
		/* Pulls the button out to the toast's corner without growing the toast past one line. */
		margin-block: calc(-1 * var(--ui-space-1));
		margin-inline-end: calc(-1 * var(--ui-space-2));
	}
</style>
