<script lang="ts">
	import { RadioGroup } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium', disabled: true },
		{ value: 'l', label: 'Large' }
	];
</script>

<RadioGroup label="Size" options={sizes} />
<RadioGroup label="Gift box size" options={sizes} value="s" disabled />
