<script lang="ts">
	import { Badge } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Badge>Draft</Badge>
	<Badge variant="accent">Published</Badge>
</div>

<style>
	.brand {
		display: flex;
		gap: var(--ui-space-2);
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-sm: 999px;
	}
</style>
