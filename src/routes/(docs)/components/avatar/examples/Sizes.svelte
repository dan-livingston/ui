<script lang="ts">
	import { Avatar } from '@dan-livingston/ui';
</script>

<div class="people">
	<Avatar name="Ada Lovelace" style="inline-size: 1.5rem" />
	<Avatar name="Ada Lovelace" />
	<Avatar name="Ada Lovelace" style="inline-size: 4rem" />
</div>

<style>
	.people {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}
</style>
