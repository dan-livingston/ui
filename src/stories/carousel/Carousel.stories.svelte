<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Carousel, type CarouselSlide } from '#lib';
	import preview from '../../../.storybook/preview';

	const landscapes: CarouselSlide[] = [
		{ value: 'mountains', label: 'Mountains' },
		{ value: 'lakes', label: 'Lakes' },
		{ value: 'forests', label: 'Forests' }
	];

	const captions: Record<string, string> = {
		mountains: 'Granite peaks above the tree line.',
		lakes: 'Still water under a morning mist.',
		forests: 'Old pines along a winding trail.',
		deserts: 'Dunes that shift with every wind.',
		coasts: 'Cliffs where the land meets the sea.',
		glaciers: 'Rivers of ice carving out valleys.',
		meadows: 'Wildflowers in the summer sun.',
		canyons: 'Layers of rock cut by a river.'
	};

	const manyLandscapes: CarouselSlide[] = [
		...landscapes,
		{ value: 'deserts', label: 'Deserts' },
		{ value: 'coasts', label: 'Coasts' },
		{ value: 'glaciers', label: 'Glaciers' },
		{ value: 'meadows', label: 'Meadows' },
		{ value: 'canyons', label: 'Canyons' }
	];

	const arabicLandscapes: CarouselSlide[] = [
		{ value: 'mountains', label: 'جبال' },
		{ value: 'lakes', label: 'بحيرات' },
		{ value: 'forests', label: 'غابات' }
	];

	const rotation = {
		interval: 5000,
		startLabel: 'Start slide rotation',
		stopLabel: 'Stop slide rotation'
	};

	async function focusControl({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('button')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Carousel',
		component: Carousel,
		tags: ['autodocs'],
		args: {
			label: 'Landscapes',
			roleDescription: 'carousel',
			slideRoleDescription: 'slide',
			slides: landscapes,
			previousLabel: 'Previous slide',
			nextLabel: 'Next slide',
			slide: caption,
			onchange: fn()
		},
		argTypes: {
			slides: { control: false },
			slide: { control: false },
			rotation: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false }
		}
	});
</script>

{#snippet caption(landscape: CarouselSlide)}
	<div class="slide">
		<h3>{landscape.label}</h3>
		<p>{captions[landscape.value]}</p>
	</div>
{/snippet}

{#snippet arabicCaption(landscape: CarouselSlide)}
	<div class="slide">
		<h3>{landscape.label}</h3>
		<p lang="en">{captions[landscape.value]}</p>
	</div>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusControl} />

<Story name="With value" args={{ value: 'forests' }} />

<Story name="Slide picker" args={{ pickerLabel: 'Choose a slide', value: 'lakes' }} />

<Story name="Rotating" args={{ pickerLabel: 'Choose a slide', rotation }} />

<!-- Keyboard focus entering the carousel stops rotation, which shows the start control. -->
<Story
	name="Rotation stopped"
	args={{ pickerLabel: 'Choose a slide', rotation }}
	play={async (context) => {
		await focusControl(context);
		await expect(
			context.canvas.getByRole('button', { name: 'Start slide rotation' })
		).toHaveFocus();
	}}
/>

<Story name="Many slides" args={{ slides: manyLandscapes, pickerLabel: 'Choose a slide' }} />

<Story
	name="Right to left"
	args={{
		label: 'مناظر طبيعية',
		roleDescription: 'عرض شرائح',
		slideRoleDescription: 'شريحة',
		slides: arabicLandscapes,
		previousLabel: 'الشريحة السابقة',
		nextLabel: 'الشريحة التالية',
		pickerLabel: 'اختر شريحة',
		slide: arabicCaption
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Carousel {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ pickerLabel: 'Choose a slide' }} play={focusControl}>
	{#snippet template(args)}
		<div class="brand">
			<Carousel {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ pickerLabel: 'Choose a slide' }} play={focusControl}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Carousel {...args} />
		</div>
	{/snippet}
</Story>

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

	h3,
	p {
		margin: 0;
	}
</style>
