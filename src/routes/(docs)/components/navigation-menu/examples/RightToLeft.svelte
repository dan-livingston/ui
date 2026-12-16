<script lang="ts">
	import { NavigationMenu } from '@dan-livingston/ui';

	const items = [
		{ label: 'الرئيسية', href: 'https://example.com/' },
		{
			label: 'الحديقة',
			links: [
				{ label: 'النباتات', href: 'https://example.com/garden/plants' },
				{ label: 'الأدوات', href: 'https://example.com/garden/tools' }
			]
		},
		{ label: 'اتصل بنا', href: 'https://example.com/contact' }
	];
</script>

<div dir="rtl" lang="ar">
	<NavigationMenu {items} label="الرئيسية" />
</div>
