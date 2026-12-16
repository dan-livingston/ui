<script lang="ts">
	import { Button, Drawer } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<div dir="rtl" lang="ar">
	<Button onclick={() => (open = true)}>عوامل التصفية</Button>
	<Drawer bind:open closeLabel="إغلاق" description="تنطبق على كل المجلدات.">
		{#snippet heading()}
			عوامل التصفية
		{/snippet}
		<div class="actions">
			<Button onclick={() => (open = false)}>تطبيق</Button>
		</div>
	</Drawer>
</div>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
	}
</style>
