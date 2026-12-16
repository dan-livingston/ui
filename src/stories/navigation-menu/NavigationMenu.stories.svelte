<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { NavigationMenu, type NavigationMenuItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const items: NavigationMenuItem[] = [
		{ label: 'Home', href: '#home' },
		{
			label: 'Garden',
			links: [
				{ label: 'Plants', href: '#plants' },
				{ label: 'Tools', href: '#tools' },
				{ label: 'Seeds', href: '#seeds' }
			]
		},
		{
			label: 'Learn',
			links: [
				{ label: 'Guides', href: '#guides' },
				{ label: 'Planting calendar', href: '#calendar' }
			]
		},
		{ label: 'Contact', href: '#contact' }
	];

	const manySections: NavigationMenuItem[] = [
		{ label: 'Home', href: '#home' },
		...[
			'Garden and outdoor living',
			'Kitchen',
			'Bathroom',
			'Lighting',
			'Furniture',
			'Storage and organisation'
		].map((label) => ({
			label,
			links: Array.from({ length: 12 }, (_, index) => ({
				label: `${label} collection ${index + 1}`,
				href: `#${label.toLowerCase().replaceAll(' ', '-')}-${index + 1}`
			}))
		})),
		{ label: 'Contact', href: '#contact' }
	];

	const arabicItems: NavigationMenuItem[] = [
		{ label: 'الرئيسية', href: '#home' },
		{
			label: 'الحديقة',
			links: [
				{ label: 'النباتات', href: '#plants' },
				{ label: 'الأدوات', href: '#tools' }
			]
		},
		{ label: 'اتصل بنا', href: '#contact' }
	];

	/** Opens the section whose button is named `name`, as a click does. */
	async function openSection({ canvas, userEvent }: StoryContext, name: string) {
		const button = canvas.getByRole('button', { name });
		await userEvent.click(button);
		await expect(button).toHaveAttribute('aria-expanded', 'true');
	}

	const { Story } = preview.meta({
		title: 'Components/NavigationMenu',
		component: NavigationMenu,
		tags: ['autodocs'],
		args: {
			items,
			label: 'Main'
		},
		argTypes: {
			items: { control: false },
			item: { control: false },
			ref: { control: false },
			class: { control: false },
			onkeydown: { control: false },
			onfocusout: { control: false }
		}
	});
</script>

{#snippet withHomeIcon(entry: NavigationMenuItem)}
	<span class="entry">
		{#if 'href' in entry && entry.href === '#home'}
			<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
				<path d="M2 8l6-5 6 5M4 7v6h8V7" />
			</svg>
		{/if}
		{entry.label}
	</span>
{/snippet}

<Story name="Default" />

<Story name="Open section" play={(context) => openSection(context, 'Garden')} />

<Story
	name="Current page"
	args={{ current: '#tools' }}
	play={(context) => openSection(context, 'Garden')}
/>

<Story name="Current top-level page" args={{ current: '#home' }} />

<Story
	name="Item snippet"
	args={{ item: withHomeIcon }}
	play={(context) => openSection(context, 'Garden')}
/>

<Story
	name="Many sections"
	args={{ items: manySections, style: 'max-inline-size: 40rem' }}
	play={(context) => openSection(context, 'Storage and organisation')}
/>

<Story
	name="Right to left"
	args={{ items: arabicItems, label: 'الرئيسية' }}
	play={(context) => openSection(context, 'الحديقة')}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<NavigationMenu {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Themed"
	args={{ current: '#tools' }}
	play={(context) => openSection(context, 'Garden')}
>
	{#snippet template(args)}
		<div class="brand">
			<NavigationMenu {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ current: '#tools' }}
	play={(context) => openSection(context, 'Garden')}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<NavigationMenu {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.entry {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
