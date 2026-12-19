<script lang="ts">
	import { Avatar } from '@dan-livingston/ui';
</script>

<div class="people">
	<Avatar name="Ada Lovelace" style="--avatar-size: 1.5rem" />
	<Avatar name="Ada Lovelace" />
	<Avatar name="Ada Lovelace" style="--avatar-size: 4rem" />
</div>

<p class="byline">
	<Avatar name="Ada Lovelace" decorative style="--avatar-size: 1lh" />
	Ada Lovelace
</p>

<style>
	.people {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.byline {
		display: flex;
		gap: var(--ui-space-2);
		margin-block: var(--ui-space-4) 0;
	}
</style>
