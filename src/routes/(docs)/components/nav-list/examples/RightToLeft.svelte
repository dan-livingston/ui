<script lang="ts">
	import { NavList, Sidebar, type NavListLink, type NavListSection } from '@dan-livingston/ui';

	interface MailLink extends NavListLink {
		count: number;
	}

	const sections: NavListSection<MailLink>[] = [
		{
			links: [
				{ label: 'البريد الوارد', href: 'https://example.com/inbox', count: 12 },
				{ label: 'المسودات', href: 'https://example.com/drafts', count: 3 }
			]
		},
		{
			heading: 'المجلدات',
			links: [
				{ label: 'الإيصالات', href: 'https://example.com/folders/receipts', count: 40 },
				{ label: 'السفر', href: 'https://example.com/folders/travel', count: 7 }
			]
		}
	];
</script>

<div dir="rtl" lang="ar">
	<Sidebar aria-label="البريد">
		{#snippet toggle()}
			القائمة
		{/snippet}
		<NavList {sections} current="https://example.com/inbox">
			{#snippet trailing(link: MailLink)}
				{link.count}
			{/snippet}
		</NavList>
	</Sidebar>
</div>
