<!--
	A group of controls that takes one tab stop, moving between its controls with the arrow keys,
	following the WAI-ARIA toolbar pattern: https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { Attachment } from 'svelte/attachments';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusableElements, inTabOrder } from '../focus/focusable.js';
	import { focusForKey } from '../list-navigation/focus-for-key.js';
	import { orientedIndex } from '../list-navigation/list-navigation.js';
	import type { ToolbarProps } from './toolbar.js';

	let {
		label,
		orientation = 'horizontal',
		children,
		class: className,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		onfocusin: consumerOnfocusin,
		...rest
	}: ToolbarProps = $props();

	// A popover's controls belong to the popup, not the toolbar's row.
	const outOfReach = '[aria-hidden="true"], [popover]';
	// Fields whose arrow keys move a caret or change the value, as the browser handles them.
	const arrowKeyField =
		'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="reset"], [type="submit"]), select, textarea, [contenteditable]:not([contenteditable="false"])';
	// Changes that can add or remove a control. The toolbar's own `tabindex` writes are watched
	// too, for a control that drops its own when disabled, but `sync` skips unchanged values, so
	// they settle after one pass.
	const watched = [
		'disabled',
		'tabindex',
		'href',
		'type',
		'contenteditable',
		'hidden',
		'inert',
		'aria-hidden',
		'popover'
	];

	// Controls the toolbar took out of the tab order itself. Any other control with a negative
	// tabindex was kept out of it by its author, so it stays out of the toolbar's too.
	const demoted = new WeakSet<HTMLElement>();

	function itemsOf(toolbar: HTMLElement): HTMLElement[] {
		return focusableElements(toolbar).filter((element) => {
			if (!inTabOrder(element) && !demoted.has(element)) return false;
			// Hidden by CSS, such as a control a narrow layout drops, it can't take focus.
			if (!element.checkVisibility({ visibilityProperty: true })) return false;
			const hidden = element.closest(outOfReach);
			return !hidden || !toolbar.contains(hidden);
		});
	}

	// The control Tab enters the toolbar on: the first, until another takes focus, so Tab back in
	// returns to the control last used.
	let tabStop: HTMLElement | undefined;

	// The tab stop as the last sync left it, which focus may have moved on from since.
	let synced: HTMLElement | undefined;

	function sync(toolbar: HTMLElement, resized: ResizeObserver) {
		const items = itemsOf(toolbar);
		if (!tabStop || !items.includes(tabStop)) tabStop = items[0];
		for (const item of items) {
			const tabIndex = item === tabStop ? 0 : -1;
			if (tabIndex < 0) demoted.add(item);
			if (item.tabIndex !== tabIndex) item.tabIndex = tabIndex;
		}
		if (tabStop === synced) return;
		if (synced) {
			resized.unobserve(synced);
			// A tab stop that was hidden rather than removed or disabled would be a second one once
			// shown again. One that dropped its own tabindex, as a disabled slider does, is left be.
			if (!items.includes(synced) && synced.tabIndex >= 0) {
				demoted.add(synced);
				synced.tabIndex = -1;
			}
		}
		synced = tabStop;
		if (tabStop) resized.observe(tabStop);
	}

	let resync: (() => void) | undefined;

	const rovingTabStop: Attachment<HTMLDivElement> = (toolbar) => {
		// CSS can hide the tab stop, or show controls in an empty toolbar, without touching the
		// DOM; either one resizes what's observed.
		// Syncing in the next frame, as observing a new tab stop within this callback would report
		// an undelivered notification as an error.
		const resized = new ResizeObserver(() => requestAnimationFrame(() => resync?.()));
		resync = () => sync(toolbar, resized);
		resized.observe(toolbar);
		resync();
		const mutated = new MutationObserver(resync);
		mutated.observe(toolbar, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: watched
		});
		return () => {
			mutated.disconnect();
			resized.disconnect();
			resync = undefined;
		};
	};

	function onfocusin(event: ElementEvent<FocusEvent, HTMLDivElement>) {
		const target = event.target as HTMLElement;
		if (!itemsOf(event.currentTarget).includes(target)) return;
		tabStop = target;
		resync?.();
	}

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLDivElement>) {
		if ((event.target as Element).matches(arrowKeyField)) return;
		const toolbar = event.currentTarget;
		const items = itemsOf(toolbar);
		// Every control found can take focus, so none is skipped as disabled.
		const navigable = items.map(() => ({}));
		focusForKey(
			event,
			() => items,
			(from, key) =>
				orientedIndex(navigable, from, key, orientation, getComputedStyle(toolbar).direction)
		);
	}
</script>

<div
	{...rest}
	bind:this={ref}
	class={['toolbar', className]}
	role="toolbar"
	aria-label={label}
	aria-orientation={orientation}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onfocusin={composed(consumerOnfocusin, onfocusin)}
	{@attach rovingTabStop}
>
	{@render children()}
</div>

<style>
	:where(.toolbar) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1);
		padding: var(--ui-space-1);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);

		&:where([aria-orientation='vertical']) {
			flex-direction: column;
			align-items: stretch;
			inline-size: max-content;
		}
	}
</style>
