<script lang="ts">
	import { Sidebar } from '@dan-livingston/ui';
</script>

<Sidebar aria-label="Library" style="--sidebar-inline-size: 20rem">
	{#snippet toggle()}
		Library
	{/snippet}
	<ul class="links">
		<li><a href="https://example.com/recently-added">Recently added</a></li>
		<li><a href="https://example.com/playlists">Playlists</a></li>
		<li><a href="https://example.com/downloaded">Downloaded</a></li>
	</ul>
</Sidebar>

<style>
	.links {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
