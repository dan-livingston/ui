<script lang="ts">
	import { Button } from '@dan-livingston/ui';
</script>

<Button>
	<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d="M8 3v10M3 8h10" />
	</svg>
	New file
</Button>

<style>
	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
