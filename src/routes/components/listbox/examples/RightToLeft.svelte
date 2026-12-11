<script lang="ts">
	import { Listbox } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'تفاح' },
		{ value: 'apricot', label: 'مشمش' },
		{ value: 'banana', label: 'موز' },
		{ value: 'cherry', label: 'كرز' }
	];
</script>

<div dir="rtl" lang="ar">
	<Listbox label="فاكهة" options={fruits} multiple value={['apple', 'cherry']} />
</div>
