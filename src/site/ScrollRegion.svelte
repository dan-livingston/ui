<!-- A region that scrolls sideways when its content, such as a wide table, doesn't fit. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<!-- Keyboard users can only scroll a region they can focus, so it's in the tab order. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll-region" role="region" aria-label={label} tabindex="0">
	{@render children()}
</div>
