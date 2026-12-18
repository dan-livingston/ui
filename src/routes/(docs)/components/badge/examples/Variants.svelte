<script lang="ts">
	import { Badge } from '@dan-livingston/ui';
</script>

<div class="badges">
	<Badge>Backlog</Badge>
	<Badge variant="accent">In progress</Badge>
	<Badge variant="success">Done</Badge>
	<Badge variant="warning">High priority</Badge>
	<Badge variant="danger">Urgent</Badge>
</div>

<style>
	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}
</style>
