<script lang="ts">
	import { RadioGroup } from '@dan-livingston/ui';

	const sizes = [
		{ value: 's', label: 'Small' },
		{ value: 'm', label: 'Medium' },
		{ value: 'l', label: 'Large' }
	];
</script>

<div class="brand">
	<RadioGroup label="Size" options={sizes} value="m" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-icon-size: 1.25rem;
	}
</style>
