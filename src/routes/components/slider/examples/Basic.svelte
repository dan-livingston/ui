<script lang="ts">
	import { Slider } from '@dan-livingston/ui';

	let volume = $state(40);
</script>

<Slider label="Volume" bind:value={volume} />
