<!--
	A line that divides content, with the WAI-ARIA separator role:
	https://www.w3.org/TR/wai-aria-1.2/#separator. The APG has no pattern for a static separator; a
	focusable one, which resizes the panes beside it, is the window splitter pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { SeparatorProps } from './separator.js';

	let {
		orientation = 'horizontal',
		decorative = false,
		class: className,
		ref = $bindable(),
		...rest
	}: SeparatorProps = $props();

	// A focusable separator is a window splitter, which this isn't, so a `tabindex` is dropped.
	const attributes = $derived({ ...rest, tabindex: undefined });
</script>

<div
	{...attributes}
	bind:this={ref}
	class={['separator', className]}
	data-orientation={orientation}
	role={decorative ? undefined : 'separator'}
	aria-orientation={decorative ? undefined : orientation}
></div>

<style>
	:where(.separator) {
		border: 0 solid var(--ui-color-border);

		@media (forced-colors: active) {
			border-color: CanvasText;
		}
	}

	:where(.separator[data-orientation='horizontal']) {
		/*
			Fills a flex container too, where an empty item would otherwise shrink to nothing, less any
			margin, which 100% would overflow by. Unprefixed `stretch` isn't in Firefox; this alias is
			in all three engines.
		*/
		inline-size: -webkit-fill-available;
		border-block-start-width: var(--ui-border-width);
	}

	:where(.separator[data-orientation='vertical']) {
		align-self: stretch;
		border-inline-start-width: var(--ui-border-width);
	}
</style>
