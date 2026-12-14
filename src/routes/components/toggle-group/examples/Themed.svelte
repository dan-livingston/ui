<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const alignments = [
		{ value: 'left', label: 'Left' },
		{ value: 'center', label: 'Center' },
		{ value: 'right', label: 'Right' }
	];
</script>

<div class="brand">
	<ToggleGroup label="Text alignment" items={alignments} value={['center']} />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
		--ui-radius-sm: 8px;
	}
</style>
