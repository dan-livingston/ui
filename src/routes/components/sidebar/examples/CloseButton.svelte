<script lang="ts">
	import { Sidebar } from '@dan-livingston/ui';
</script>

<Sidebar aria-label="Account" closeLabel="Close">
	{#snippet toggle()}
		Account
	{/snippet}
	<ul class="links">
		<li><a href="https://example.com/profile">Profile</a></li>
		<li><a href="https://example.com/billing">Billing</a></li>
		<li><a href="https://example.com/security">Security</a></li>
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
