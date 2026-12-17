<script lang="ts">
	import { RadioGroup } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium' },
		{ value: 'l', label: 'Large' }
	];
</script>

<RadioGroup label="Size" options={sizes} value="s" orientation="horizontal" />
