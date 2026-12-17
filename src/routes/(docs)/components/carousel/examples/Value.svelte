<script lang="ts">
	import { Carousel, type CarouselSlide } from '@dan-livingston/ui';

	let value = $state('lakes');
	const landscapes = [
		{ value: 'mountains', label: 'Mountains' },
		{ value: 'lakes', label: 'Lakes' },
		{ value: 'forests', label: 'Forests' }
	];

	const captions: Record<string, string> = {
		mountains: 'Granite peaks above the tree line.',
		lakes: 'Still water under a morning mist.',
		forests: 'Old pines along a winding trail.'
	};
</script>

<Carousel
	label="Destinations"
	roleDescription="carousel"
	slideRoleDescription="slide"
	slides={landscapes}
	previousLabel="Previous slide"
	nextLabel="Next slide"
	bind:value
>
	{#snippet slide(landscape: CarouselSlide)}
		<div class="slide">
			<strong>{landscape.label}</strong>
			<p>{captions[landscape.value]}</p>
		</div>
	{/snippet}
</Carousel>

<p>Showing {landscapes.find((landscape) => landscape.value === value)?.label}</p>

<style>
	.slide {
		display: grid;
		place-content: center;
		gap: var(--ui-space-2);
		min-block-size: 10rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		text-align: center;
	}

	p {
		margin: 0;
	}
</style>
