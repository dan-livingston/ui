<script lang="ts">
	import { AlertDialog, Button } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<div dir="rtl" lang="ar">
	<Button onclick={() => (open = true)}>حذف الملف</Button>
	<AlertDialog bind:open description="لا يمكن التراجع عن ذلك." cancelLabel="إلغاء">
		{#snippet heading()}
			حذف الملف؟
		{/snippet}
		{#snippet actions()}
			<Button onclick={() => (open = false)}>حذف</Button>
		{/snippet}
	</AlertDialog>
</div>
