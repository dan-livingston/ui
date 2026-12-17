<script lang="ts">
	import { Combobox } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'تفاح' },
		{ value: 'apricot', label: 'مشمش' },
		{ value: 'banana', label: 'موز' },
		{ value: 'cherry', label: 'كرز' }
	];
</script>

<div dir="rtl" lang="ar">
	<Combobox label="فاكهة" options={fruits} />
	<Combobox
		label="فواكه"
		options={fruits}
		value={['banana', 'cherry']}
		multiple
		removeButtonLabel={(label: string) => `إزالة ${label}`}
	/>
</div>
