<script module lang="ts">
	import {
		Button,
		Combobox,
		FieldGroup,
		Select,
		TextArea,
		TextField,
		type FieldGroupProps
	} from '#lib';
	import preview from '../../../.storybook/preview';

	const priorities = [
		{ value: 'low', label: 'Low' },
		{ value: 'medium', label: 'Medium' },
		{ value: 'high', label: 'High' }
	];

	const people = [
		{ value: 'ada', label: 'Ada Lovelace' },
		{ value: 'grace', label: 'Grace Hopper' }
	];

	const { Story } = preview.meta({
		title: 'Components/FieldGroup',
		component: FieldGroup,
		tags: ['autodocs'],
		args: { children: contact },
		argTypes: {
			children: { control: false },
			actions: { control: false },
			ref: { control: false },
			class: { control: false },
			layout: { control: 'inline-radio', options: ['stack', 'columns'] }
		}
	});
</script>

{#snippet contact()}
	<TextField label="Name" />
	<TextField label="Email" type="email" />
	<TextArea label="Message" />
{/snippet}

{#snippet issue()}
	<TextField label="Title" required style="grid-column: 1 / -1" />
	<TextArea label="Description" style="grid-column: 1 / -1" />
	<Select label="Priority" options={priorities} value="medium" />
	<Combobox label="Assignee" placeholder="Unassigned" options={people} />
{/snippet}

{#snippet buttons()}
	<Button>Cancel</Button>
	<Button type="submit">Send</Button>
{/snippet}

{#snippet arabicContact()}
	<TextField label="الاسم" />
	<TextField label="البريد الإلكتروني" type="email" />
{/snippet}

{#snippet arabicButtons()}
	<Button>إلغاء</Button>
	<Button type="submit">إرسال</Button>
{/snippet}

{#snippet many()}
	{#each { length: 12 }, index (index)}
		<TextField label={`Field ${index + 1}`} />
	{/each}
	<TextArea label="Notes" style="grid-column: 1 / -1" />
{/snippet}

{#snippet wide(args: FieldGroupProps)}
	<div class="wide">
		<FieldGroup {...args} />
	</div>
{/snippet}

<Story name="Default" />

<Story name="With a legend" args={{ legend: 'Contact' }} />

<Story name="Columns" args={{ layout: 'columns' }} template={wide} />

<Story name="Spanning fields" args={{ layout: 'columns', children: issue }} template={wide} />

<Story name="With actions" args={{ actions: buttons }} />

<Story
	name="Right to left"
	args={{ legend: 'اتصل بنا', layout: 'columns', children: arabicContact, actions: arabicButtons }}
>
	{#snippet template(args)}
		<div class="wide" dir="rtl" lang="ar">
			<FieldGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Many fields"
	args={{ legend: 'Profile', layout: 'columns', children: many, actions: buttons }}
	template={wide}
/>

<Story name="Themed" args={{ legend: 'Contact', actions: buttons }}>
	{#snippet template(args)}
		<div class="brand">
			<FieldGroup {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ legend: 'Contact', actions: buttons }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<FieldGroup {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.wide {
		inline-size: 40rem;
		max-inline-size: 100%;
	}
</style>
