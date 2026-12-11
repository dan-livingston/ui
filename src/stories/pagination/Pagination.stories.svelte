<script module lang="ts">
	import { fn } from 'storybook/test';
	import { Pagination } from '#lib';
	import preview from '../../../.storybook/preview';

	const pageLabel = (page: string) => `Page ${page}`;
	const href = (page: number) => `#page-${page}`;

	const { Story } = preview.meta({
		title: 'Components/Pagination',
		component: Pagination,
		tags: ['autodocs'],
		args: {
			count: 20,
			page: 1,
			label: 'Pagination',
			previousLabel: 'Previous',
			nextLabel: 'Next',
			pageLabel,
			onchange: fn()
		},
		argTypes: {
			pageLabel: { control: false },
			href: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="Middle page" args={{ page: 10 }} />

<Story name="Last page" args={{ page: 20 }} />

<Story name="Few pages" args={{ count: 4, page: 2 }} />

<Story name="More siblings and boundaries" args={{ page: 10, siblingCount: 2, boundaryCount: 2 }} />

<Story name="Links" args={{ page: 10, href }} />

<Story name="Links on the first page" args={{ href }} />

<Story
	name="Many pages"
	args={{ count: 5000, page: 2500, siblingCount: 2, style: 'max-inline-size: 24rem' }}
/>

<Story
	name="Right to left"
	args={{
		page: 12,
		label: 'ترقيم الصفحات',
		previousLabel: 'السابق',
		nextLabel: 'التالي',
		pageLabel: (page: string) => `الصفحة ${page}`,
		locale: 'ar-EG'
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Pagination {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ page: 10 }}>
	{#snippet template(args)}
		<div class="brand">
			<Pagination {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ page: 10 }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Pagination {...args} />
		</div>
	{/snippet}
</Story>
