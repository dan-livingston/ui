<script lang="ts">
	import { FieldGroup, Select, TextArea, TextField } from '@dan-livingston/ui';

	const priorities = [
		{ value: 'low', label: 'Low' },
		{ value: 'medium', label: 'Medium' },
		{ value: 'high', label: 'High' }
	];
</script>

<FieldGroup layout="columns">
	<TextField label="Title" name="title" style="grid-column: 1 / -1" />
	<Select label="Priority" name="priority" options={priorities} value="medium" />
	<TextField label="Component" name="component" />
	<TextArea label="Description" name="description" style="grid-column: 1 / -1" />
</FieldGroup>
