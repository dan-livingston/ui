<script lang="ts">
	import { Select } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium', disabled: true },
		{ value: 'l', label: 'Large' }
	];
</script>

<Select label="Size" options={sizes} placeholder="Choose a size" />
<Select label="Colour" options={sizes} value="s" disabled />
