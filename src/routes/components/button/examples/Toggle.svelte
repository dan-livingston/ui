<script lang="ts">
	import { Button } from '@dan-livingston/ui';

	let pressed = $state(false);
</script>

<Button bind:pressed>Bold</Button>
<p>Bold is {pressed ? 'on' : 'off'}</p>
