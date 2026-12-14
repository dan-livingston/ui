<script lang="ts">
	import { TextArea } from '@dan-livingston/ui';

	let message = $state('Dear Ada,\nThanks for the notes.');
	let words = $derived(message.split(/\s+/).filter(Boolean).length);
</script>

<TextArea label="Message" bind:value={message} />
<p>{words} {words === 1 ? 'word' : 'words'}</p>
