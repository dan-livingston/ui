<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, RangeCalendar } from '#lib';
	import preview from '../../../.storybook/preview';

	/** Chooses a first date and hovers a later one, so the range the second would make is drawn. */
	async function previewRange({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('gridcell', { name: 'Friday, March 20, 2026' }));
		await userEvent.hover(canvas.getByRole('gridcell', { name: 'Tuesday, March 24, 2026' }));
		// Only the first date is selected; the rest of the range is drawn, not marked.
		await expect(canvas.getAllByRole('gridcell', { selected: true })).toHaveLength(1);
		await expect(canvas.getByText('Now choose the check-out date')).toBeVisible();
	}

	/** Tabs past the month buttons onto the grid's tab stop, so the focused date shows its ring. */
	async function focusDate({ canvas, userEvent }: StoryContext) {
		const tabStop = canvas.getAllByRole('gridcell').find((cell) => cell.tabIndex === 0);
		for (let tabs = 0; tabs < 3 && document.activeElement !== tabStop; tabs++) {
			await userEvent.tab();
		}
		await expect(tabStop).toHaveFocus();
	}

	async function submitEmpty({ canvas, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('button', { name: 'Book' }));
		const first = canvas.getByRole('gridcell', { name: 'Sunday, March 1, 2026' });
		await expect(first).toHaveAttribute('aria-invalid', 'true');
	}

	const { Story } = preview.meta({
		title: 'Components/RangeCalendar',
		component: RangeCalendar,
		tags: ['autodocs'],
		args: {
			label: 'Stay',
			startLabel: 'Check-in',
			endLabel: 'Check-out',
			previousMonthLabel: 'Previous month',
			nextMonthLabel: 'Next month',
			month: '2026-03',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			value: { control: false },
			onchange: { control: false }
		}
	});

	const march = { start: '2026-03-12', end: '2026-03-15' };
</script>

<Story name="Default" />

<Story name="With value" args={{ value: march }} />

<Story name="Focused" args={{ value: march }} play={focusDate} />

<Story
	name="Choosing the end"
	args={{ value: march, endPrompt: 'Now choose the check-out date' }}
	play={previewRange}
/>

<Story
	name="Six weeks, long month name, across months"
	args={{
		label: 'Séjour',
		startLabel: 'Arrivée',
		endLabel: 'Départ',
		previousMonthLabel: 'Mois précédent',
		nextMonthLabel: 'Mois suivant',
		previousYearLabel: 'Année précédente',
		nextYearLabel: 'Année suivante',
		locale: 'fr',
		firstDayOfWeek: 1,
		month: '2026-11',
		value: { start: '2026-11-23', end: '2026-12-04' }
	}}
/>

<Story name="Min and max" args={{ min: '2026-03-09', max: '2026-03-27', value: march }} />

<Story name="Disabled" args={{ value: march, disabled: true }} />

<Story
	name="With error"
	args={{ description: 'Up to two weeks.', error: 'Stay at least one night.', value: march }}
/>

<Story
	name="Required, submitted empty"
	args={{ label: 'Stay (required)', startName: 'from', endName: 'to', required: true }}
	play={submitEmpty}
>
	{#snippet template(args)}
		<form class="booking" onsubmit={(event) => event.preventDefault()}>
			<RangeCalendar {...args} />
			<Button type="submit">Book</Button>
		</form>
	{/snippet}
</Story>

<Story
	name="Right to left"
	args={{
		label: 'الإقامة',
		startLabel: 'الوصول',
		endLabel: 'المغادرة',
		previousMonthLabel: 'الشهر السابق',
		nextMonthLabel: 'الشهر التالي',
		locale: 'ar-EG',
		firstDayOfWeek: 6,
		value: march
	}}
	play={focusDate}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<RangeCalendar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: march }} play={focusDate}>
	{#snippet template(args)}
		<div class="brand">
			<RangeCalendar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: march, min: '2026-03-05' }} play={focusDate}>
	{#snippet template(args)}
		<div class="forced-dark">
			<RangeCalendar {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.booking {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
