<script lang="ts">
	import { Button } from '@dan-livingston/ui';

	let sent = $state(false);
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		sent = true;
	}}
>
	<Button type="submit">Send</Button>
	<Button type="reset" onclick={() => (sent = false)}>Clear</Button>
</form>
<p>{sent ? 'Sent' : 'Not sent yet'}</p>
