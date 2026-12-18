<!--
	A key combination in running text, as a page would place it. `copies` renders several, so a
	server render can show two instances.
-->
<script lang="ts">
	import { Kbd, type KbdProps } from '#lib';

	let { copies = 1, ...props }: Omit<KbdProps, 'ref'> & { copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<p>Press <Kbd {...props} /> to search.</p>
{/each}
