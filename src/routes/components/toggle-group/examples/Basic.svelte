<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const alignments = [
		{ value: 'left', label: 'Left' },
		{ value: 'center', label: 'Center' },
		{ value: 'right', label: 'Right' }
	];
</script>

<ToggleGroup label="Text alignment" items={alignments} value={['left']} />
