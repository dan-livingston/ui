<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Grid, type TableColumn } from '#lib';
	import preview from '../../../.storybook/preview';

	interface Planet {
		name: string;
		type: string;
		moons: number;
		radius: number;
	}

	const planets: Planet[] = [
		{ name: 'Mercury', type: 'Terrestrial', moons: 0, radius: 2440 },
		{ name: 'Venus', type: 'Terrestrial', moons: 0, radius: 6052 },
		{ name: 'Earth', type: 'Terrestrial', moons: 1, radius: 6371 },
		{ name: 'Mars', type: 'Terrestrial', moons: 2, radius: 3390 },
		{ name: 'Jupiter', type: 'Gas giant', moons: 95, radius: 69911 },
		{ name: 'Saturn', type: 'Gas giant', moons: 146, radius: 58232 },
		{ name: 'Uranus', type: 'Ice giant', moons: 28, radius: 25362 },
		{ name: 'Neptune', type: 'Ice giant', moons: 16, radius: 24622 }
	];

	const columns: TableColumn<Planet>[] = [
		{ key: 'name', label: 'Planet', sortable: true },
		{ key: 'type', label: 'Type', sortable: true },
		{ key: 'moons', label: 'Moons', sortable: true, align: 'end' },
		{ key: 'radius', label: 'Radius (km)', align: 'end' }
	];

	const arabicPlanets: Planet[] = [
		{ name: 'عطارد', type: 'صخري', moons: 0, radius: 2440 },
		{ name: 'الزهرة', type: 'صخري', moons: 0, radius: 6052 },
		{ name: 'الأرض', type: 'صخري', moons: 1, radius: 6371 },
		{ name: 'المريخ', type: 'صخري', moons: 2, radius: 3390 }
	];

	const arabicColumns: TableColumn<Planet>[] = [
		{ key: 'name', label: 'الكوكب', sortable: true },
		{ key: 'type', label: 'النوع', sortable: true },
		{ key: 'moons', label: 'الأقمار', sortable: true, align: 'end' },
		{ key: 'radius', label: 'نصف القطر (كم)', align: 'end' }
	];

	/** Many rows with long text, to stress wrapping and length. */
	const manyRows: Planet[] = Array.from({ length: 40 }, (_, index) => ({
		name: `Minor planet ${index + 1} with a provisional designation that runs long`,
		type: index % 3 === 0 ? 'Trans-Neptunian object in the scattered disc' : 'Main-belt asteroid',
		moons: index % 4,
		radius: 100 + index * 37
	}));

	/** Tabs into the grid and moves focus to the first row's Type cell, whose focus ring then shows. */
	async function focusCell({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await userEvent.keyboard('{ArrowDown}{ArrowRight}');
		await expect(canvas.getAllByText('Terrestrial')[0]).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Grid',
		component: Grid<Planet>,
		tags: ['autodocs'],
		args: {
			rows: planets,
			columns,
			caption: 'Planets of the solar system',
			rowHeader: 'name',
			onsortchange: fn()
		},
		argTypes: {
			rows: { control: false },
			columns: { control: false },
			sort: { control: false },
			onsortchange: { control: false },
			cell: { control: false },
			empty: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet withWidgets(row: Planet, column: TableColumn<Planet>)}
	{#if column.key === 'name'}
		<a href="#{row.name}">{row.name}</a>
	{:else if column.key === 'radius'}
		<span class="radius">
			<span class="bar" style:inline-size="{(row.radius / 69911) * 6}rem" aria-hidden="true"></span>
			{row.radius.toLocaleString('en')}
		</span>
	{:else}
		{row[column.key]}
	{/if}
{/snippet}

{#snippet noPlanets()}
	No planets match your search.
{/snippet}

<Story name="Default" />

<Story name="Focused cell" play={focusCell} />

<Story name="Sorted" args={{ sort: { column: 'moons', direction: 'descending' } }} />

<Story name="Without a row header" args={{ rowHeader: undefined }} />

<Story
	name="Without a caption"
	args={{ caption: undefined, 'aria-label': 'Planets of the solar system' }}
/>

<Story name="Cell snippet" args={{ cell: withWidgets }} />

<Story name="Empty" args={{ rows: [], empty: noPlanets }} />

<Story
	name="Many rows"
	args={{ rows: manyRows, caption: 'Minor planets', style: 'max-inline-size: 40rem' }}
/>

<Story
	name="Right to left"
	args={{
		rows: arabicPlanets,
		columns: arabicColumns,
		caption: 'كواكب المجموعة الشمسية',
		sort: { column: 'moons', direction: 'ascending' }
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Grid {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ sort: { column: 'name', direction: 'ascending' } }} play={focusCell}>
	{#snippet template(args)}
		<div class="brand">
			<Grid {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ sort: { column: 'name', direction: 'ascending' } }}
	play={focusCell}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<Grid {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.radius {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.bar {
		block-size: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-accent);
	}
</style>
