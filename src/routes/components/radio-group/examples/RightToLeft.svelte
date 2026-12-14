<script lang="ts">
	import { RadioGroup } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'صغير' },
		{ value: 'm', label: 'متوسط' },
		{ value: 'l', label: 'كبير' }
	];
</script>

<div dir="rtl" lang="ar">
	<RadioGroup label="الحجم" options={sizes} value="m" />
</div>
