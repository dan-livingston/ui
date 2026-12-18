<script lang="ts">
	import { FieldGroup, Select, TextField } from '@dan-livingston/ui';

	const rooms = [
		{ value: 'single', label: 'Single' },
		{ value: 'double', label: 'Double' },
		{ value: 'suite', label: 'Suite' }
	];
</script>

<FieldGroup layout="columns">
	<TextField label="Guest" name="guest" />
	<TextField label="Email" name="email" type="email" />
	<Select label="Room" name="room" options={rooms} value="double" />
</FieldGroup>
