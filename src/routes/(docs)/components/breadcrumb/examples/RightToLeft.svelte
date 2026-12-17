<script lang="ts">
	import { Breadcrumb } from '@dan-livingston/ui';

	const trail = [
		{ label: 'الرئيسية', href: 'https://example.com/' },
		{ label: 'الحديقة', href: 'https://example.com/garden' },
		{ label: 'الأدوات', href: 'https://example.com/garden/tools' },
		{ label: 'مقص التقليم', href: 'https://example.com/garden/tools/pruning-shears' }
	];
</script>

<div dir="rtl" lang="ar">
	<Breadcrumb items={trail} label="مسار التنقل" />
</div>
