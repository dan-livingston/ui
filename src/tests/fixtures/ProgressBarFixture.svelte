<!-- Progress bars rendered side by side, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { ProgressBar, type ProgressBarProps } from '#lib';

	let { copies = 1, ...props }: Omit<ProgressBarProps, 'ref'> & { copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<ProgressBar {...props} />
{/each}
