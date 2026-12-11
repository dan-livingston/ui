<script lang="ts">
	import { Carousel, type CarouselSlide } from '@dan-livingston/ui';

	const landscapes = [
		{ value: 'mountains', label: 'جبال' },
		{ value: 'lakes', label: 'بحيرات' },
		{ value: 'forests', label: 'غابات' }
	];
</script>

<div dir="rtl" lang="ar">
	<Carousel
		label="مناظر طبيعية"
		roleDescription="عرض شرائح"
		slideRoleDescription="شريحة"
		slides={landscapes}
		previousLabel="الشريحة السابقة"
		nextLabel="الشريحة التالية"
		pickerLabel="اختر شريحة"
	>
		{#snippet slide(landscape: CarouselSlide)}
			<div class="slide">
				<strong>{landscape.label}</strong>
			</div>
		{/snippet}
	</Carousel>
</div>

<style>
	.slide {
		display: grid;
		place-content: center;
		min-block-size: 10rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}
</style>
