<!--
	A tooltip that describes its trigger, shown on hover and focus, following the WAI-ARIA tooltip
	pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/
	It stays open while the pointer is on the trigger or the tooltip, and Escape dismisses it, as
	WCAG 1.4.13 (content on hover or focus) asks.
-->
<script lang="ts">
	import { createAttachmentKey, type Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { createPopup } from '../popup/create-popup.js';
	import {
		joinStyles,
		mergeTrigger,
		type TooltipProps,
		type TooltipTrigger,
		type TooltipTriggerAttributes
	} from './tooltip.js';

	let {
		text,
		children,
		side = 'top',
		align = 'center',
		delay = 300,
		class: className,
		style,
		ref = $bindable(),
		id: idProp,
		onpointerenter: consumerOnpointerenter,
		onpointerleave: consumerOnpointerleave,
		...attributes
	}: TooltipProps = $props();

	// The types already leave these out; dropping them here too keeps the tooltip out of the tab order.
	let rest = $derived(
		Object.fromEntries(
			Object.entries(attributes).filter(
				([name]) => name !== 'tabindex' && name !== 'contenteditable'
			)
		)
	);

	// Long enough for the pointer to cross the gap between the trigger and the tooltip.
	const hideDelay = 300;

	const id = $props.id();
	const popup = createPopup(id);
	const listenersKey = createAttachmentKey();

	let tooltipId = $derived(idProp ?? `${id}-tooltip`);
	let hovered = $state(false);
	let focused = $state(false);
	let dismissed = $state(false);
	let open = $derived((hovered || focused) && !dismissed);
	let target = $derived(popup.target({ open, side, align }));

	let showTimer: ReturnType<typeof setTimeout> | undefined;
	let hideTimer: ReturnType<typeof setTimeout> | undefined;

	function hover() {
		clearTimeout(hideTimer);
		// Back before the hide delay ran out: still hovered, but a fresh hover undoes an Escape.
		if (hovered) {
			dismissed = false;
			return;
		}
		clearTimeout(showTimer);
		showTimer = setTimeout(() => {
			hovered = true;
			dismissed = false;
		}, delay);
	}

	function unhover() {
		clearTimeout(showTimer);
		clearTimeout(hideTimer);
		hideTimer = setTimeout(() => (hovered = false), hideDelay);
	}

	const listen: Attachment<HTMLElement> = (node) => {
		const off = [
			on(node, 'pointerenter', hover),
			on(node, 'pointerleave', unhover),
			on(node, 'focusin', () => {
				focused = true;
				dismissed = false;
			}),
			on(node, 'focusout', () => (focused = false))
		];
		return () => off.forEach((remove) => remove());
	};

	// With no text there is no tooltip, so the trigger gets nothing that points at or opens one.
	let triggerAttributes: TooltipTriggerAttributes = $derived(
		text ? { ...popup.anchor, 'aria-describedby': tooltipId, [listenersKey]: listen } : popup.anchor
	);
	const trigger: TooltipTrigger = (own) => mergeTrigger(triggerAttributes, own);

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		// A hover still waiting to show the tooltip would otherwise bring it back.
		clearTimeout(showTimer);
		if (open) dismissed = true;
	}

	$effect(() => () => {
		clearTimeout(showTimer);
		clearTimeout(hideTimer);
	});
</script>

<svelte:document {onkeydown} />

{@render children(trigger)}

{#if text}
	<span
		{...rest}
		bind:this={ref}
		id={tooltipId}
		role="tooltip"
		class={['tooltip', className]}
		{...target}
		style={joinStyles(target.style, style)}
		onpointerenter={composed(consumerOnpointerenter, hover)}
		onpointerleave={composed(consumerOnpointerleave, unhover)}
	>
		{text}
	</span>
{/if}

<style>
	:where(.tooltip) {
		box-sizing: border-box;
		/* The area above or below the trigger is only as wide as the trigger; text may overflow it. */
		inline-size: max-content;
		max-inline-size: 20rem;
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-2);
		/* The same color as the background, so the edge shows only in forced colors mode. */
		border: var(--ui-border-width) solid var(--ui-color-fg);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-fg);
		color: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;
		overflow-wrap: break-word;

		@media (forced-colors: active) {
			border-color: CanvasText;
			background: Canvas;
			color: CanvasText;
		}
	}
</style>
