<!--
	A carousel whose slide snippet is plain text, so a server render driven from the browser, where
	props must be serializable, can still cover it. Each slide reads "<label> slide". `copies` renders
	several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Carousel, type CarouselProps, type CarouselSlide } from '#lib';

	let { copies = 1, ...props }: Omit<CarouselProps, 'slide'> & { copies?: number } = $props();
</script>

{#snippet slide(item: CarouselSlide)}
	<p>{item.label} slide</p>
{/snippet}

{#each { length: copies }, copy (copy)}
	<Carousel {...props} {slide} />
{/each}
