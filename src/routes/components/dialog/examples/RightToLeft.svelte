<script lang="ts">
	import { Button, Dialog } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<div dir="rtl" lang="ar">
	<Button onclick={() => (open = true)}>حذف الملف</Button>
	<Dialog bind:open closeLabel="إغلاق" description="لا يمكن التراجع عن ذلك.">
		{#snippet heading()}
			حذف الملف
		{/snippet}
		<div class="actions">
			<Button onclick={() => (open = false)}>إلغاء</Button>
			<Button onclick={() => (open = false)}>حذف</Button>
		</div>
	</Dialog>
</div>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--ui-space-2);
	}
</style>
