<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'البريد الوارد', href: 'https://example.com/inbox' },
				{ label: 'المرسل', href: 'https://example.com/sent' },
				{ label: 'الأرشيف', href: 'https://example.com/archive' }
			]
		}
	];
</script>

<div dir="rtl" lang="ar">
	<Sidebar aria-label="البريد" closeLabel="إغلاق">
		{#snippet toggle()}
			القائمة
		{/snippet}
		<NavList {sections} current="https://example.com/inbox" />
	</Sidebar>
</div>
