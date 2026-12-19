<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { NavList, type NavListLink, type NavListSection } from '#lib';
	import preview from '../../../.storybook/preview';

	interface CountedLink extends NavListLink {
		count: number;
	}

	const sections: NavListSection<CountedLink>[] = [
		{
			links: [
				{ label: 'All issues', href: '#all', count: 29 },
				{ label: 'Assigned to me', href: '#mine', count: 4 }
			]
		},
		{
			heading: 'Projects',
			links: [
				{ label: 'Compiler', href: '#compiler', count: 11 },
				{ label: 'Docs', href: '#docs', count: 8 },
				{ label: 'Tooling', href: '#tooling', count: 6 }
			]
		}
	];

	const manySections: NavListSection<CountedLink>[] = [
		'Garden and outdoor living',
		'Kitchen',
		'Storage and organisation for every room of the house'
	].map((heading) => ({
		heading,
		links: Array.from({ length: 8 }, (_, index) => ({
			label: `${heading} collection ${index + 1}`,
			href: `#${heading.toLowerCase().replaceAll(' ', '-')}-${index + 1}`,
			count: (index + 1) * 123
		}))
	}));

	const arabicSections: NavListSection<CountedLink>[] = [
		{
			links: [
				{ label: 'كل المسائل', href: '#all', count: 29 },
				{ label: 'المسندة إلي', href: '#mine', count: 4 }
			]
		},
		{
			heading: 'المشاريع',
			links: [
				{ label: 'المترجم', href: '#compiler', count: 11 },
				{ label: 'الأدوات', href: '#tooling', count: 6 }
			]
		}
	];

	/** Tabs to the first link, All issues, so its focus ring shows. */
	async function focusFirstLink({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('link', { name: /^All issues/ })).toHaveFocus();
	}

	// The stories' args take the default link type, so the snippet reads its count back out.
	const countOf = (link: NavListLink) => (link as CountedLink).count;

	const { Story } = preview.meta({
		title: 'Components/NavList',
		component: NavList,
		tags: ['autodocs'],
		args: {
			sections,
			current: '#all',
			style: 'max-inline-size: 16rem'
		},
		argTypes: {
			sections: { control: false },
			trailing: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet count(link: NavListLink)}
	{countOf(link)}
{/snippet}

<Story name="Default" />

<Story name="Focused" args={{ current: '#mine' }} play={focusFirstLink} />

<Story name="Focused current page" play={focusFirstLink} />

<Story name="No current page" args={{ current: undefined }} />

<Story name="Current page in a section" args={{ current: '#docs' }} />

<Story name="Trailing count" args={{ trailing: count }} />

<Story
	name="Many sections"
	args={{ sections: manySections, current: '#kitchen-3', trailing: count }}
/>

<Story name="Right to left" args={{ sections: arabicSections, trailing: count }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<NavList {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ trailing: count }}>
	{#snippet template(args)}
		<div class="brand">
			<NavList {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ trailing: count }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<NavList {...args} />
		</div>
	{/snippet}
</Story>
