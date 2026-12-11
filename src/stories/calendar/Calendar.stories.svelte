<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Button, Calendar } from '#lib';
	import preview from '../../../.storybook/preview';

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
		title: 'Components/Calendar',
		component: Calendar,
		tags: ['autodocs'],
		args: {
			label: 'Due date',
			previousMonthLabel: 'Previous month',
			nextMonthLabel: 'Next month',
			month: '2026-03',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With value" args={{ value: '2026-03-12' }} />

<Story name="Focused" args={{ value: '2026-03-12' }} play={focusDate} />

<Story
	name="Year buttons"
	args={{ previousYearLabel: 'Previous year', nextYearLabel: 'Next year', value: '2026-03-12' }}
/>

<Story
	name="Six weeks, long month name"
	args={{
		label: 'Date de livraison',
		previousMonthLabel: 'Mois précédent',
		nextMonthLabel: 'Mois suivant',
		previousYearLabel: 'Année précédente',
		nextYearLabel: 'Année suivante',
		locale: 'fr',
		firstDayOfWeek: 1,
		month: '2026-11',
		value: '2026-11-30'
	}}
/>

<Story name="Min and max" args={{ min: '2026-03-09', max: '2026-03-27', value: '2026-03-12' }} />

<Story name="Disabled" args={{ value: '2026-03-12', disabled: true }} />

<Story name="With description" args={{ description: 'Invoices are due on a weekday.' }} />

<Story
	name="With error"
	args={{ description: 'Invoices are due on a weekday.', error: 'Choose a weekday.' }}
/>

<Story
	name="Required, submitted empty"
	args={{ label: 'Check-in (required)', name: 'check-in', required: true }}
	play={submitEmpty}
>
	{#snippet template(args)}
		<form class="booking" onsubmit={(event) => event.preventDefault()}>
			<Calendar {...args} />
			<Button type="submit">Book</Button>
		</form>
	{/snippet}
</Story>

<Story
	name="Another locale"
	args={{
		label: 'Date d’échéance',
		previousMonthLabel: 'Mois précédent',
		nextMonthLabel: 'Mois suivant',
		locale: 'fr',
		firstDayOfWeek: 1,
		value: '2026-03-12'
	}}
/>

<Story
	name="Right to left"
	args={{
		label: 'تاريخ الاستحقاق',
		previousMonthLabel: 'الشهر السابق',
		nextMonthLabel: 'الشهر التالي',
		locale: 'ar-EG',
		firstDayOfWeek: 6,
		value: '2026-03-12'
	}}
	play={focusDate}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Calendar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: '2026-03-12' }} play={focusDate}>
	{#snippet template(args)}
		<div class="brand">
			<Calendar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed error" args={{ error: 'Choose a weekday.', value: '2026-03-14' }}>
	{#snippet template(args)}
		<div class="brand">
			<Calendar {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ value: '2026-03-12', min: '2026-03-05' }}
	play={focusDate}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<Calendar {...args} />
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
