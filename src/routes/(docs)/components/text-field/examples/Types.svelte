<script lang="ts">
	import { TextField } from '@dan-livingston/ui';
</script>

<div class="fields">
	<TextField label="Password" type="password" autocomplete="current-password" />
	<TextField label="Phone" type="tel" autocomplete="tel" />
	<TextField label="Website" type="url" placeholder="https://" />
	<TextField label="Search docs" type="search" />
</div>

<style>
	.fields {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
