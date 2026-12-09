<script lang="ts">
	import { Select } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'تفاح' },
		{ value: 'apricot', label: 'مشمش' },
		{ value: 'banana', label: 'موز' },
		{ value: 'cherry', label: 'كرز' }
	];
</script>

<div dir="rtl" lang="ar">
	<Select label="فاكهة" options={fruits} value="cherry" />
</div>
