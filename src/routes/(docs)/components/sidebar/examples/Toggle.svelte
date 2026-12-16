<script lang="ts">
	import { Sidebar } from '@dan-livingston/ui';
</script>

<Sidebar aria-label="Files">
	{#snippet toggle()}
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 4h12M2 8h12M2 12h12" />
		</svg>
		Files
	{/snippet}
	<ul class="links">
		<li><a href="https://example.com/recent">Recent</a></li>
		<li><a href="https://example.com/shared">Shared with me</a></li>
		<li><a href="https://example.com/trash">Trash</a></li>
	</ul>
</Sidebar>

<style>
	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}

	.links {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
