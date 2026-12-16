<script lang="ts">
	import { NumberField } from '@dan-livingston/ui';

	let guests: number | undefined = $state(4);
</script>

<NumberField
	label="Guests"
	bind:value={guests}
	min={1}
	max={12}
	decrementLabel="Fewer guests"
	incrementLabel="More guests"
/>
<p>{guests === undefined ? 'How many are coming?' : `Table for ${guests}.`}</p>
