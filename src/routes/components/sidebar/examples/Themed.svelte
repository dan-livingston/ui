<script lang="ts">
	import { Sidebar } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Sidebar aria-label="Settings" closeLabel="Close">
		{#snippet toggle()}
			Settings
		{/snippet}
		<ul class="links">
			<li><a href="https://example.com/general">General</a></li>
			<li><a href="https://example.com/notifications">Notifications</a></li>
			<li><a href="https://example.com/privacy">Privacy</a></li>
		</ul>
	</Sidebar>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(97% 0.02 165), oklch(26% 0.03 165));
		--ui-color-border: light-dark(oklch(55% 0.06 165), oklch(60% 0.06 165));
	}

	.links {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
