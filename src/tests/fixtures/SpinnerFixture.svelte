<!-- Spinners rendered side by side, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { Spinner, type SpinnerProps } from '#lib';

	let { copies = 1, ...props }: Omit<SpinnerProps, 'ref'> & { copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Spinner {...props} />
{/each}
