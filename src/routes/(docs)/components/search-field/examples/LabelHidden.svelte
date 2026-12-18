<script lang="ts">
	import { Button, SearchField } from '@dan-livingston/ui';
</script>

<header class="toolbar">
	<SearchField class="search" label="Search issues" labelHidden clearLabel="Clear search" />
	<Button>New issue</Button>
</header>

<style>
	.toolbar {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.toolbar :global(.search) {
		flex: 1;
	}
</style>
