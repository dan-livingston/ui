<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn, within } from 'storybook/test';
	import { DatePicker } from '#lib';
	import preview from '../../../.storybook/preview';

	/** Opens the calendar from its button, so the dialog and its focused date show. */
	async function openCalendar({ args, canvas, canvasElement, userEvent }: StoryContext) {
		await userEvent.click(canvas.getByRole('button', { name: String(args.buttonLabel) }));
		// The open dialog makes the rest of the page inert, so it's found from the document.
		const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog');
		await expect(dialog).toBeVisible();
		await expect(within(dialog).getByRole('gridcell', { selected: true })).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/DatePicker',
		component: DatePicker,
		tags: ['autodocs'],
		// An open calendar's modal makes everything outside it inert, so on the docs page each story gets its own frame.
		parameters: { docs: { story: { inline: false, height: '28rem' } } },
		args: {
			label: 'Due date',
			buttonLabel: 'Choose date',
			previousMonthLabel: 'Previous month',
			nextMonthLabel: 'Next month',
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

<Story name="Open" args={{ value: '2026-03-12' }} play={openCalendar} />

<Story
	name="Open with every button"
	args={{
		value: '2026-03-12',
		previousYearLabel: 'Previous year',
		nextYearLabel: 'Next year',
		closeLabel: 'Cancel'
	}}
	play={openCalendar}
/>

<Story
	name="Open, min and max"
	args={{ value: '2026-03-12', min: '2026-03-09', max: '2026-03-27' }}
	play={openCalendar}
/>

<Story
	name="Long labels, six weeks"
	args={{
		label: 'Date de livraison souhaitée',
		buttonLabel: 'Choisir une date',
		previousMonthLabel: 'Mois précédent',
		nextMonthLabel: 'Mois suivant',
		previousYearLabel: 'Année précédente',
		nextYearLabel: 'Année suivante',
		closeLabel: 'Annuler',
		locale: 'fr',
		firstDayOfWeek: 1,
		value: '2026-11-30'
	}}
	play={openCalendar}
/>

<Story name="With placeholder" args={{ placeholder: 'MM/DD/YYYY' }} />

<Story name="Disabled" args={{ value: '2026-03-12', disabled: true }} />

<Story name="With description" args={{ description: 'Invoices are due on a weekday.' }} />

<Story
	name="With error"
	args={{
		value: '2026-03-14',
		description: 'Invoices are due on a weekday.',
		error: 'Choose a weekday.'
	}}
/>

<Story
	name="Right to left"
	args={{
		label: 'تاريخ الاستحقاق',
		buttonLabel: 'اختر التاريخ',
		previousMonthLabel: 'الشهر السابق',
		nextMonthLabel: 'الشهر التالي',
		locale: 'ar-EG',
		firstDayOfWeek: 6,
		value: '2026-03-12'
	}}
	play={openCalendar}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<DatePicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: '2026-03-12' }} play={openCalendar}>
	{#snippet template(args)}
		<div class="brand">
			<DatePicker {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed error" args={{ value: '2026-03-14', error: 'Choose a weekday.' }}>
	{#snippet template(args)}
		<div class="brand">
			<DatePicker {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ value: '2026-03-12', min: '2026-03-05' }}
	play={openCalendar}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<DatePicker {...args} />
		</div>
	{/snippet}
</Story>
