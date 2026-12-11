<script lang="ts">
	import { Listbox } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium', disabled: true },
		{ value: 'l', label: 'Large' }
	];
</script>

<Listbox label="Size" options={sizes} />
<Listbox label="Gift box size" options={sizes} value={['s']} disabled />
