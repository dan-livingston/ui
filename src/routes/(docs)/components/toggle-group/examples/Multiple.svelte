<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const textStyles = [
		{ value: 'bold', label: 'Bold' },
		{ value: 'italic', label: 'Italic' },
		{ value: 'underline', label: 'Underline' }
	];

	let value = $state(['bold', 'underline']);
</script>

<ToggleGroup label="Text style" items={textStyles} multiple bind:value />
<p>Pressed: {value.join(', ') || 'none'}</p>
