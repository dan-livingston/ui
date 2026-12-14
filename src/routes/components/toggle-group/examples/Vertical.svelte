<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const alignments = [
		{ value: 'top', label: 'Top' },
		{ value: 'middle', label: 'Middle' },
		{ value: 'bottom', label: 'Bottom' }
	];
</script>

<ToggleGroup label="Vertical alignment" items={alignments} orientation="vertical" value={['top']} />
