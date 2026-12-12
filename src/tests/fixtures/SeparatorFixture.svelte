<!--
	A separator between two lines of text, as a page would place it. `copies` renders several, so a
	server render can show two instances.
-->
<script lang="ts">
	import { Separator, type SeparatorProps } from '#lib';

	let { copies = 1, ...props }: Omit<SeparatorProps, 'ref'> & { copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<p>Account</p>
	<Separator {...props} />
	<p>Sign out</p>
{/each}
