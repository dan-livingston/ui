<script lang="ts">
	import { ToggleGroup } from '@dan-livingston/ui';

	const views = [
		{ value: 'list', label: 'List' },
		{ value: 'grid', label: 'Grid' }
	];
</script>

<h3 id="view-heading">View</h3>
<ToggleGroup aria-labelledby="view-heading" items={views} value={['list']} />
