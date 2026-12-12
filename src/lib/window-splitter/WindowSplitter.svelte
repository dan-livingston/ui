<!--
	Two panes with a splitter between them that the user drags, or moves with the keyboard, to
	resize them, following the WAI-ARIA window splitter pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { isDragging, startDrag } from '../events/pointer-drag.js';
	import {
		splitterRange,
		splitterValue,
		nextRestore,
		toggleCollapse,
		valueForKey,
		valueForSize,
		type WindowSplitterProps
	} from './window-splitter.js';

	let {
		label,
		primary,
		secondary,
		value = $bindable(),
		min = 0,
		max = 100,
		step = 5,
		orientation = 'vertical',
		onchange,
		class: className,
		style,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		onpointerdown: consumerOnpointerdown,
		onpointermove: consumerOnpointermove,
		onlostpointercapture: consumerOnlostpointercapture,
		...rest
	}: WindowSplitterProps = $props();

	const id = $props.id();
	const primaryId = `${id}-primary`;

	let range = $derived(splitterRange(min, max));
	let current = $derived(splitterValue(value, range));
	let vertical = $derived(orientation === 'vertical');
	let tracks = $derived(`minmax(0, ${current}fr) auto minmax(0, ${100 - current}fr)`);

	let primaryPane: HTMLDivElement | undefined = $state();
	let secondaryPane: HTMLDivElement | undefined = $state();

	/** Where Enter returns a collapsed primary pane to: the position it last left for its minimum. */
	let restore: number | undefined;

	/** The pointer's offset from the primary pane's size while a drag is under way. */
	let drag: { grab: number; from: number } | undefined;

	function commit(next: number, from = current) {
		if (next === current) return;
		restore = nextRestore(next, from, restore, range);
		value = next;
		onchange?.(next);
	}

	const direction = () => (ref ? getComputedStyle(ref).direction : 'ltr');

	function onkeydown(event: KeyboardEvent) {
		// Shortcuts such as Alt+Left, which goes back, stay the browser's.
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const next =
			event.key === 'Enter'
				? toggleCollapse(current, restore, range)
				: valueForKey(event.key, current, {
						range,
						step,
						orientation,
						direction: direction()
					});
		if (next === undefined) return;
		event.preventDefault();
		commit(next);
	}

	/** The pointer's distance from the primary pane's start edge, and that pane's size. */
	function measure(event: PointerEvent) {
		const box = primaryPane!.getBoundingClientRect();
		if (!vertical) return { along: event.clientY - box.top, size: box.height };
		const along = direction() === 'rtl' ? box.right - event.clientX : event.clientX - box.left;
		return { along, size: box.width };
	}

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (!startDrag(event, ref)) return;
		const { along, size } = measure(event);
		drag = { grab: along - size, from: current };
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (!drag || !isDragging(event)) return;
		const other = secondaryPane!.getBoundingClientRect();
		const { along, size } = measure(event);
		const available = size + (vertical ? other.width : other.height);
		commit(valueForSize(along - drag.grab, available, range), drag.from);
	}

	function onlostpointercapture() {
		drag = undefined;
	}

	/**
	 * Puts a pane in the tab order while its content overflows it, so the keyboard can scroll it.
	 * Chrome and Firefox do this for any scroller with nothing focusable inside; Safari doesn't.
	 */
	function keyboardScrollable(pane: HTMLElement) {
		const update = () => {
			const { clientWidth: width, clientHeight: height } = pane;
			// A collapsed pane has no room to scroll in, though its content overflows it.
			const open = width > 0 && height > 0;
			const overflows = pane.scrollHeight > height || pane.scrollWidth > width;
			if (open && overflows) pane.tabIndex = 0;
			else pane.removeAttribute('tabindex');
		};
		// The pane's own box changes as the splitter moves, its children's as the content changes.
		const resized = new ResizeObserver(update);
		const observe = () => {
			resized.disconnect();
			for (const element of [pane, ...pane.children]) resized.observe(element);
		};
		const replaced = new MutationObserver(observe);
		replaced.observe(pane, { childList: true });
		observe();
		update();
		return () => {
			resized.disconnect();
			replaced.disconnect();
		};
	}
</script>

<div
	class={['window-splitter', orientation, className]}
	{style}
	style:grid-template-columns={vertical ? tracks : null}
	style:grid-template-rows={vertical ? null : tracks}
>
	<div
		bind:this={primaryPane}
		id={primaryId}
		class="pane"
		inert={current === 0}
		{@attach keyboardScrollable}
	>
		{@render primary()}
	</div>
	<!--
		The window splitter pattern makes the separator focusable, and moves it with the keyboard and
		pointer, which a focusable separator is for: ARIA counts it as a widget then.
	-->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		{...rest}
		bind:this={ref}
		class="splitter"
		role="separator"
		tabindex="0"
		aria-label={label}
		aria-valuenow={current}
		aria-valuemin={range.min}
		aria-valuemax={range.max}
		aria-orientation={orientation}
		aria-controls={primaryId}
		onkeydown={composed(consumerOnkeydown, onkeydown)}
		onpointerdown={composed(consumerOnpointerdown, onpointerdown)}
		onpointermove={composed(consumerOnpointermove, onpointermove)}
		onlostpointercapture={composed(consumerOnlostpointercapture, onlostpointercapture)}
	>
		<div class="line"></div>
	</div>
	<div bind:this={secondaryPane} class="pane" inert={current === 100} {@attach keyboardScrollable}>
		{@render secondary()}
	</div>
</div>

<style>
	:where(.window-splitter) {
		display: grid;
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.pane) {
		overflow: auto;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(var(--ui-focus-ring-width) * -1);
		}
	}

	:where(.splitter) {
		display: grid;
		touch-action: none;

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(var(--ui-focus-ring-width) * -1);
		}
	}

	:where(.vertical .splitter) {
		justify-items: center;
		inline-size: var(--ui-space-2);
		cursor: col-resize;
	}

	:where(.horizontal .splitter) {
		align-items: center;
		block-size: var(--ui-space-2);
		cursor: row-resize;
	}

	:where(.line) {
		background: var(--ui-color-border);

		@media (forced-colors: active) {
			background: CanvasText;
		}
	}

	:where(.vertical .line) {
		inline-size: var(--ui-border-width);
	}

	:where(.horizontal .line) {
		block-size: var(--ui-border-width);
	}

	:where(.splitter:hover .line) {
		background: var(--ui-color-accent);

		@media (forced-colors: active) {
			background: Highlight;
		}
	}
</style>
