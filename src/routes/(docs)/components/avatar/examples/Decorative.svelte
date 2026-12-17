<script lang="ts">
	import { Avatar } from '@dan-livingston/ui';
	import portrait from './portrait.svg';
</script>

<p class="byline">
	<Avatar name="Ada Lovelace" src={portrait} decorative />
	Ada Lovelace
</p>

<style>
	.byline {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0;
	}
</style>
