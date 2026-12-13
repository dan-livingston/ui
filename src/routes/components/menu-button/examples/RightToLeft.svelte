<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = [
		{ value: 'open', label: 'فتح' },
		{
			value: 'share',
			label: 'مشاركة',
			items: [
				{ value: 'email', label: 'البريد الإلكتروني' },
				{ value: 'link', label: 'نسخ الرابط' }
			]
		},
		{ value: 'rename', label: 'إعادة التسمية' }
	];
</script>

<div dir="rtl" lang="ar">
	<MenuButton items={actions}>ملف</MenuButton>
</div>
