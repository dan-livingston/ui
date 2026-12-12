<script lang="ts">
	import { Carousel, type CarouselSlide } from '@dan-livingston/ui';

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

<div class="brand">
	<Carousel
		label="Parks"
		roleDescription="carousel"
		slideRoleDescription="slide"
		slides={landscapes}
		previousLabel="Previous slide"
		nextLabel="Next slide"
		pickerLabel="Choose a slide"
	>
		{#snippet slide(landscape: CarouselSlide)}
			<div class="slide">
				<strong>{landscape.label}</strong>
				<p>{captions[landscape.value]}</p>
			</div>
		{/snippet}
	</Carousel>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
	}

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
