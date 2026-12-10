<script module lang="ts">
	import { Breadcrumb, type BreadcrumbItem } from '#lib';
	import preview from '../../../.storybook/preview';

	const trail: BreadcrumbItem[] = [
		{ label: 'Home', href: '#home' },
		{ label: 'Garden', href: '#garden' },
		{ label: 'Tools', href: '#tools' },
		{ label: 'Pruning shears', href: '#pruning-shears' }
	];

	const longTrail: BreadcrumbItem[] = [
		{ label: 'Home', href: '#home' },
		{ label: 'Garden and outdoor living', href: '#garden' },
		{ label: 'Tools and equipment', href: '#tools' },
		{ label: 'Hand tools', href: '#hand-tools' },
		{ label: 'Cutting and pruning', href: '#cutting' },
		{ label: 'Bypass pruning shears with a locking catch', href: '#pruning-shears' }
	];

	const arabicTrail: BreadcrumbItem[] = [
		{ label: 'الرئيسية', href: '#home' },
		{ label: 'الحديقة', href: '#garden' },
		{ label: 'الأدوات', href: '#tools' },
		{ label: 'مقص التقليم', href: '#pruning-shears' }
	];

	const { Story } = preview.meta({
		title: 'Components/Breadcrumb',
		component: Breadcrumb,
		tags: ['autodocs'],
		args: {
			items: trail,
			label: 'Breadcrumb'
		},
		argTypes: {
			items: { control: false },
			item: { control: false },
			separator: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet withHomeIcon(item: BreadcrumbItem)}
	{#if item.href === '#home'}
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 8l6-5 6 5M4 7v6h8V7" />
		</svg>
	{/if}
	{item.label}
{/snippet}

{#snippet dot()}
	•
{/snippet}

<Story name="Default" />

<Story name="Current page only" args={{ items: trail.slice(0, 1) }} />

<Story name="Item snippet" args={{ item: withHomeIcon }} />

<Story name="Custom separator" args={{ separator: dot }} />

<Story name="Long trail" args={{ items: longTrail, style: 'max-inline-size: 24rem' }} />

<Story name="Right to left" args={{ items: arabicTrail, label: 'مسار التنقل' }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Breadcrumb {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			<Breadcrumb {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<Breadcrumb {...args} />
		</div>
	{/snippet}
</Story>
