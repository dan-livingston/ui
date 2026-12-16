<script lang="ts">
	import { Button, Toast, type ToastItem } from '@dan-livingston/ui';

	let toasts: ToastItem[] = $state([]);
	let saves = 0;
</script>

<div dir="rtl" lang="ar">
	<Button onclick={() => toasts.push({ id: `save-${++saves}`, message: 'تم حفظ المسودة.' })}>
		حفظ المسودة
	</Button>
	<Toast label="الإشعارات" dismissLabel="إغلاق" bind:toasts />
</div>
