<!--
	A scroller for content that may not fit, such as a wide table, code or an image. While its
	content overflows it, it's a tab stop, so the keyboard can scroll it, and, once named, a region,
	so a screen reader says what took focus, as in
	https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/. While the content fits, it's neither,
	and Tab passes it by. The APG has no pattern for a scroller; this follows the region role:
	https://www.w3.org/TR/wai-aria-1.2/#region
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { keyboardScrollable } from '../focus/keyboard-scrollable.js';
	import type { ScrollRegionProps } from './scroll-region.js';

	let {
		children,
		'aria-label': label,
		'aria-labelledby': labelledBy,
		class: className,
		ref = $bindable(),
		...rest
	}: ScrollRegionProps = $props();

	const named = $derived(Boolean(label || labelledBy));
</script>

<!--
	The name goes on only with the role: a name on an element with no role, a generic one, is
	prohibited, and assistive technology may ignore it. The attachment sets or removes the role and
	tab stop on every change, so it owns them.
-->
<div
	{...rest}
	bind:this={ref}
	class={['scroll-region', className]}
	{@attach keyboardScrollable({
		role: named ? 'region' : undefined,
		'aria-labelledby': (named && labelledBy) || undefined,
		'aria-label': (named && label) || undefined
	})}
>
	{@render children()}
</div>

<style>
	/*
		The scroller fills its container and scrolls content wider than it or, given a block size,
		taller. A scroller as wide as its content, at fit-content, would give a grid or flex track the
		content's min-content width, as Firefox does by the spec, and widen the track rather than scroll.
	*/
	:where(.scroll-region) {
		overflow: auto;
		color: var(--ui-color-fg);

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			/* Inside the scroller, so an ancestor that clips its overflow, such as a pane, keeps it. */
			outline-offset: calc(var(--ui-focus-ring-width) * -1);
		}
	}
</style>
