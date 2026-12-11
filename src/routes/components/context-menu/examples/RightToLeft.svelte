<script lang="ts">
	import { ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const actions: ContextMenuEntry[] = [
		{ value: 'open', label: 'فتح' },
		{
			value: 'open-with',
			label: 'فتح باستخدام',
			items: [
				{ value: 'editor', label: 'محرر النصوص' },
				{ value: 'viewer', label: 'عارض الصور' }
			]
		},
		{ value: 'rename', label: 'إعادة التسمية' }
	];
</script>

<div dir="rtl" lang="ar">
	<ContextMenu label="إجراءات الملف" items={actions}>
		<div class="area">انقر بزر الفأرة الأيمن هنا</div>
	</ContextMenu>
</div>

<style>
	.area {
		display: grid;
		place-items: center;
		min-block-size: 8rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) dashed var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}
</style>
