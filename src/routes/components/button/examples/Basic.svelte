<script lang="ts">
	import { Button } from '@dan-livingston/ui';

	let saved = $state(0);
</script>

<Button onclick={() => saved++}>Save</Button>
<p>Saved {saved} times</p>
