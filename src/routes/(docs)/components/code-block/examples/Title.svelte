<script lang="ts">
	import { CodeBlock } from '@dan-livingston/ui';

	const code = `:root {
	--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
}`;
</script>

<CodeBlock
	{code}
	title="theme.css"
	copyLabel="Copy code of theme.css"
	copiedMessage="Copied"
	copyFailedMessage="Copy failed"
/>
