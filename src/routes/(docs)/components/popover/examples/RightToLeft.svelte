<script lang="ts">
	import { Button, Popover } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<Popover closeLabel="إغلاق">
		{#snippet trigger()}
			مشاركة
		{/snippet}
		{#snippet heading()}
			مشاركة الملف
		{/snippet}
		<p class="text">يمكن لأي شخص لديه الرابط عرض الملف.</p>
		<Button>نسخ الرابط</Button>
	</Popover>
</div>

<style>
	.text {
		margin-block: 0 var(--ui-space-2);
	}
</style>
