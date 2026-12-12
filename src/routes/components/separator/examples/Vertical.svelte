<script lang="ts">
	import { Button, Separator } from '@dan-livingston/ui';
</script>

<div class="row">
	<Button>Cut</Button>
	<Button>Copy</Button>
	<Separator orientation="vertical" />
	<Button>Undo</Button>
	<Button>Redo</Button>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}
</style>
