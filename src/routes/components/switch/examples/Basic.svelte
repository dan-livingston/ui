<script lang="ts">
	import { Switch } from '@dan-livingston/ui';

	let wifi = $state(true);
</script>

<Switch label="Wi-Fi" bind:checked={wifi} />
