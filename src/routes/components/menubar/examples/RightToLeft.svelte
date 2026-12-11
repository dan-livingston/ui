<script lang="ts">
	import { Menubar, type MenubarItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'file',
			label: 'ملف',
			items: [
				{ value: 'new', label: 'جديد' },
				{
					value: 'recent',
					label: 'الملفات الأخيرة',
					items: [
						{ value: 'notes', label: 'ملاحظات' },
						{ value: 'todo', label: 'مهام' }
					]
				}
			]
		},
		{
			value: 'edit',
			label: 'تحرير',
			items: [
				{ value: 'undo', label: 'تراجع' },
				{ value: 'redo', label: 'إعادة' }
			]
		}
	];
</script>

<div dir="rtl" lang="ar">
	<Menubar label="المحرر" items={menus} />
</div>
