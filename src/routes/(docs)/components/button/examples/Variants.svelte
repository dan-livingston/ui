<script lang="ts">
	import { Button } from '@dan-livingston/ui';
</script>

<div class="actions">
	<Button>Cancel</Button>
	<Button variant="danger">Delete</Button>
	<Button variant="primary">Save</Button>
</div>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}
</style>
