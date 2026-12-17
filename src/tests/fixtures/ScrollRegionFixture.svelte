<!--
	Scroll regions holding a block of text sized by plain props, and a button when `withButton` is
	set, so a server render driven from the browser, where props must be serializable, can still give
	them content. `copies` renders several side by side.
-->
<script lang="ts">
	import { ScrollRegion, type ScrollRegionProps } from '#lib';

	let {
		contentInlineSize = '40rem',
		contentBlockSize,
		withButton = false,
		copies = 1,
		...props
	}: Omit<ScrollRegionProps, 'children'> & {
		contentInlineSize?: string;
		contentBlockSize?: string;
		withButton?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<ScrollRegion {...props}>
		<p
			class="content"
			style:inline-size={contentInlineSize}
			style:block-size={contentBlockSize}
			style:margin="0"
		>
			Planets by distance from the Sun
		</p>
		{#if withButton}<button type="button">Inside</button>{/if}
	</ScrollRegion>
{/each}
