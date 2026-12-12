<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn, within } from 'storybook/test';
	import { DateRangePicker } from '#lib';
	import preview from '../../../.storybook/preview';

	/** The open calendar's dialog, which makes the rest of the page inert, so it's found from the document. */
	const openDialog = ({ canvasElement }: StoryContext) =>
		within(canvasElement.ownerDocument.body).getByRole('dialog');

	/** Opens the calendar from its button, so the dialog and the range's first date show. */
	async function openCalendar(context: StoryContext) {
		const { args, canvas, userEvent } = context;
		await userEvent.click(canvas.getByRole('button', { name: String(args.buttonLabel) }));
		const dialog = openDialog(context);
		await expect(dialog).toBeVisible();
		await expect(within(dialog).getAllByRole('gridcell', { selected: true })[0]).toHaveFocus();
	}

	/** Opens the calendar and chooses a first date, so only it shows selected until a second ends the range. */
	async function startRange(context: StoryContext) {
		await openCalendar(context);
		await context.userEvent.keyboard('{ArrowDown}{Enter}');
		await expect(
			within(openDialog(context)).getByRole('gridcell', { selected: true })
		).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/DateRangePicker',
		component: DateRangePicker,
		tags: ['autodocs'],
		// An open calendar's modal makes everything outside it inert, so on the docs page each story gets its own frame.
		parameters: { docs: { story: { inline: false, height: '30rem' } } },
		args: {
			label: 'Stay',
			startLabel: 'Check-in',
			endLabel: 'Check-out',
			buttonLabel: 'Choose dates',
			previousMonthLabel: 'Previous month',
			nextMonthLabel: 'Next month',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			value: { control: false },
			changeButtonLabel: { control: false },
			onchange: { control: false }
		}
	});

	const march = { start: '2026-03-12', end: '2026-03-15' };
</script>

<Story name="Default" />

<Story name="With value" args={{ value: march }} />

<Story name="Open" args={{ value: march }} play={openCalendar} />

<Story
	name="Choosing the end"
	args={{ value: march, endPrompt: 'Now choose the check-out date' }}
	play={startRange}
/>

<Story
	name="Open with every button"
	args={{
		value: march,
		previousYearLabel: 'Previous year',
		nextYearLabel: 'Next year',
		closeLabel: 'Cancel'
	}}
	play={openCalendar}
/>

<Story
	name="Open, min and max"
	args={{ value: march, min: '2026-03-09', max: '2026-03-27' }}
	play={openCalendar}
/>

<Story
	name="Long labels, six weeks"
	args={{
		label: 'Dates de séjour souhaitées',
		startLabel: 'Date d’arrivée',
		endLabel: 'Date de départ',
		buttonLabel: 'Choisir les dates',
		previousMonthLabel: 'Mois précédent',
		nextMonthLabel: 'Mois suivant',
		previousYearLabel: 'Année précédente',
		nextYearLabel: 'Année suivante',
		closeLabel: 'Annuler',
		locale: 'fr',
		firstDayOfWeek: 1,
		value: { start: '2026-11-02', end: '2026-11-30' }
	}}
	play={openCalendar}
/>

<Story name="Disabled" args={{ value: march, disabled: true }} />

<Story name="With description" args={{ description: 'Up to two weeks, as MM/DD/YYYY.' }} />

<Story
	name="With error"
	args={{
		value: { start: '2026-03-12', end: '2026-04-15' },
		description: 'Up to two weeks, as MM/DD/YYYY.',
		error: 'Choose up to two weeks.'
	}}
/>

<Story
	name="Right to left"
	args={{
		label: 'الإقامة',
		startLabel: 'تاريخ الوصول',
		endLabel: 'تاريخ المغادرة',
		buttonLabel: 'اختر التواريخ',
		previousMonthLabel: 'الشهر السابق',
		nextMonthLabel: 'الشهر التالي',
		locale: 'ar-EG',
		firstDayOfWeek: 6,
		value: march
	}}
	play={openCalendar}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<DateRangePicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: march }} play={openCalendar}>
	{#snippet template(args)}
		<div class="brand">
			<DateRangePicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed error" args={{ value: march, error: 'Choose a weekend.' }}>
	{#snippet template(args)}
		<div class="brand">
			<DateRangePicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: march, min: '2026-03-05' }} play={openCalendar}>
	{#snippet template(args)}
		<div class="forced-dark">
			<DateRangePicker {...args} />
		</div>
	{/snippet}
</Story>
