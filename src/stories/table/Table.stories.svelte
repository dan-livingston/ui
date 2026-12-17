<script module lang="ts">
	import { fn } from 'storybook/test';
	import { Table, type TableColumn } from '#lib';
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

	/** Selects planets by name, with some of them selected, so the header's checkbox shows mixed. */
	const selectable = {
		selectionKey: 'name' as const,
		selection: ['Earth', 'Jupiter'],
		selectRowLabel: (planet: Planet) => `Select ${planet.name}`,
		selectAllLabel: 'Select all planets'
	};

	const { Story } = preview.meta({
		title: 'Components/Table',
		component: Table<Planet>,
		tags: ['autodocs'],
		args: {
			rows: planets,
			columns,
			caption: 'Planets of the solar system',
			rowHeader: 'name',
			onsortchange: fn(),
			onselectionchange: fn()
		},
		argTypes: {
			rows: { control: false },
			columns: { control: false },
			sort: { control: false },
			onsortchange: { control: false },
			selection: { control: false },
			onselectionchange: { control: false },
			selectRowLabel: { control: false },
			header: { control: false },
			cell: { control: false },
			empty: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet radiusBar(row: Planet, column: TableColumn<Planet>)}
	{#if column.key === 'radius'}
		<span class="radius">
			<span class="bar" style:inline-size="{(row.radius / 69911) * 6}rem" aria-hidden="true"></span>
			{row.radius.toLocaleString('en')}
		</span>
	{:else}
		{row[column.key]}
	{/if}
{/snippet}

{#snippet unitHeader(column: TableColumn<Planet>)}
	{#if column.key === 'radius'}
		Radius <small class="unit">(km)</small>
		<button type="button" class="help" aria-label="About the radius">?</button>
	{:else}
		{column.label}
	{/if}
{/snippet}

{#snippet noPlanets()}
	No planets match your search.
{/snippet}

<Story name="Default" />

<Story name="Sorted" args={{ sort: { column: 'moons', direction: 'descending' } }} />

<Story name="Without a row header" args={{ rowHeader: undefined }} />

<Story
	name="Without a caption"
	args={{ caption: undefined, 'aria-label': 'Planets of the solar system' }}
/>

<Story name="Cell snippet" args={{ cell: radiusBar }} />

<Story name="Selection" args={selectable} />

<Story
	name="Every row selected"
	args={{ ...selectable, selection: planets.map((planet) => planet.name) }}
/>

<Story name="Header snippet" args={{ header: unitHeader }} />

<Story name="Empty" args={{ rows: [], empty: noPlanets }} />

<Story name="Empty with selection" args={{ ...selectable, rows: [], empty: noPlanets }} />

<Story
	name="Many rows"
	args={{ rows: manyRows, caption: 'Minor planets', style: 'max-inline-size: 40rem' }}
/>

<Story name="In a narrow container" args={{ ...selectable, style: 'inline-size: 16rem' }} />

<Story
	name="Right to left"
	args={{
		rows: arabicPlanets,
		columns: arabicColumns,
		caption: 'كواكب المجموعة الشمسية',
		selectionKey: 'name',
		selection: ['الأرض'],
		selectRowLabel: (planet: Planet) => `تحديد ${planet.name}`,
		selectAllLabel: 'تحديد كل الكواكب',
		sort: { column: 'moons', direction: 'ascending' }
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Table {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ ...selectable, sort: { column: 'name', direction: 'ascending' } }}>
	{#snippet template(args)}
		<div class="brand">
			<Table {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ ...selectable, sort: { column: 'name', direction: 'ascending' } }}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<Table {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.radius {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.unit {
		color: var(--ui-color-fg-muted);
	}

	.help {
		font: inherit;
	}

	.bar {
		block-size: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-accent);
	}
</style>
