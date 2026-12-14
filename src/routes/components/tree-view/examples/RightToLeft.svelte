<script lang="ts">
	import { TreeView } from '@dan-livingston/ui';

	const files = [
		{
			value: 'documents',
			label: 'المستندات',
			children: [
				{ value: 'reports', label: 'التقارير' },
				{ value: 'notes', label: 'الملاحظات' }
			]
		},
		{ value: 'readme', label: 'اقرأني' }
	];
</script>

<div dir="rtl" lang="ar">
	<TreeView label="الملفات" nodes={files} expanded={['documents']} />
</div>
