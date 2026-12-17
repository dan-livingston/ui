<script lang="ts">
	import { Combobox } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium', disabled: true },
		{ value: 'l', label: 'Large' }
	];
</script>

<Combobox label="Size" options={sizes} />
<Combobox label="Colour" options={sizes} value={['s']} disabled />
