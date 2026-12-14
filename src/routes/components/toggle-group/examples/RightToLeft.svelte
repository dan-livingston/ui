<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const alignments = [
		{ value: 'right', label: 'يمين' },
		{ value: 'center', label: 'وسط' },
		{ value: 'left', label: 'يسار' }
	];
</script>

<div dir="rtl" lang="ar">
	<ToggleGroup label="محاذاة النص" items={alignments} value={['right']} />
</div>
