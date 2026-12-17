<script lang="ts">
	import { ScrollRegion } from '@dan-livingston/ui';
</script>

<div class="brand">
	<ScrollRegion aria-label="Build command">
		<pre><code
				>pnpm run build && pnpm run preview --host 0.0.0.0 --port 4173 --strictPort --open</code
			></pre>
	</ScrollRegion>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(70% 0.12 165));
		--ui-focus-ring-width: 3px;
	}
</style>
