<script lang="ts">
	import { TimeField } from '@dan-livingston/ui';

	let alarm: string | undefined = $state('07:00');
</script>

<TimeField label="Alarm" bind:value={alarm} />
<p>{alarm === undefined ? 'No alarm set.' : `Alarm at ${alarm}.`}</p>
