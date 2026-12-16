<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const alignments = [
		{ value: 'left', label: 'Left' },
		{ value: 'center', label: 'Center' },
		{ value: 'right', label: 'Right' },
		{ value: 'justify', label: 'Justify', disabled: true }
	];
</script>

<div class="stack">
	<ToggleGroup label="Text alignment" items={alignments} value={['left']} />
	<ToggleGroup label="Locked alignment" items={alignments} value={['left']} disabled />
</div>

<style>
	.stack {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-2);
	}
</style>
