<script lang="ts">
	import { CodeBlock } from '@dan-livingston/ui';
</script>

<div class="brand">
	<CodeBlock
		code="pnpm add @dan-livingston/ui"
		title="Install"
		copyLabel="Copy code of Install"
		copiedMessage="Copied"
		copyFailedMessage="Copy failed"
	/>
</div>

<style>
	.brand {
		flex: 1;
		--ui-color-border: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
	}
</style>
