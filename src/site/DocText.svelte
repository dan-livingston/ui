<!-- A doc comment's text, with `backticked` spans as code. -->
<script lang="ts">
	let { text }: { text: string } = $props();
</script>

{#each text.split('`') as part, index (index)}{#if index % 2}<code>
			{part}
		</code>{:else}{part}{/if}{/each}
