<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Tabs, type TabsItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const planets: TabsItem[] = [
		{ value: 'mercury', label: 'Mercury' },
		{ value: 'venus', label: 'Venus' },
		{ value: 'earth', label: 'Earth' },
		{ value: 'mars', label: 'Mars' }
	];

	const facts: Record<string, string> = {
		mercury: 'The smallest planet, and the closest to the Sun.',
		venus: 'The hottest planet, wrapped in clouds of sulphuric acid.',
		earth: 'The only planet known to carry life.',
		mars: 'A cold desert with the tallest volcano in the solar system.',
		jupiter: 'The largest planet, a gas giant with a storm larger than Earth.',
		saturn: 'A gas giant ringed with ice and rock.',
		uranus: 'An ice giant that rolls around the Sun on its side.',
		neptune: 'The windiest planet, and the farthest from the Sun.'
	};

	const arabicPlanets: TabsItem[] = [
		{ value: 'mercury', label: 'عطارد' },
		{ value: 'venus', label: 'الزهرة' },
		{ value: 'earth', label: 'الأرض' },
		{ value: 'mars', label: 'المريخ' }
	];

	const allPlanets: TabsItem[] = [
		...planets,
		{ value: 'jupiter', label: 'Jupiter' },
		{ value: 'saturn', label: 'Saturn' },
		{ value: 'uranus', label: 'Uranus' },
		{ value: 'neptune', label: 'Neptune' }
	];

	async function focusTab({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getAllByRole('tab', { selected: true })[0]).toHaveFocus();
	}

	async function focusNextTab(context: StoryContext) {
		await focusTab(context);
		await context.userEvent.keyboard('{ArrowRight}');
		await expect(context.canvas.getByRole('tab', { name: 'Venus' })).toHaveFocus();
		await expect(context.canvas.getByRole('tab', { name: 'Mercury' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
	}

	const { Story } = preview.meta({
		title: 'Components/Tabs',
		component: Tabs,
		tags: ['autodocs'],
		args: {
			label: 'Planets',
			tabs: planets,
			panel: fact,
			onchange: fn()
		},
		argTypes: {
			tabs: { control: false },
			tab: { control: false },
			panel: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false },
			orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
			activation: { control: 'inline-radio', options: ['automatic', 'manual'] }
		}
	});
</script>

{#snippet fact(planet: TabsItem)}
	<p>{facts[planet.value]}</p>
{/snippet}

{#snippet arabicFact(planet: TabsItem)}
	<p lang="en">{facts[planet.value]}</p>
{/snippet}

{#snippet planetTab(planet: TabsItem)}
	<span class="planet-tab">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="8" cy="8" r="5" />
		</svg>
		{planet.label}
	</span>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusTab} />

<Story name="With value" args={{ value: 'mars' }} />

<Story
	name="Disabled tab"
	args={{ tabs: planets.map((planet) => ({ ...planet, disabled: planet.value === 'earth' })) }}
/>

<Story name="Vertical" args={{ orientation: 'vertical' }} play={focusTab} />

<Story name="Manual activation" args={{ activation: 'manual' }} play={focusNextTab} />

<Story name="Tab snippet" args={{ tab: planetTab }} />

<Story name="Many tabs" args={{ tabs: allPlanets, value: 'neptune' }} />

<Story name="Right to left" args={{ tabs: arabicPlanets, panel: arabicFact, label: 'الكواكب' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Tabs {...args} />
			<Tabs {...args} orientation="vertical" />
		</div>
	{/snippet}
</Story>

<Story name="Themed" play={focusTab}>
	{#snippet template(args)}
		<div class="brand">
			<Tabs {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusTab}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Tabs {...args} />
		</div>
	{/snippet}
</Story>

<style>
	p {
		margin: 0;
	}

	.planet-tab {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
