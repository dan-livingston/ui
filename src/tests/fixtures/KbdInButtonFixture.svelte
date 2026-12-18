<!--
	A key combination inside a Button, as an app shows the shortcut for a button's action.
	`withPlainButton` adds a Button with text alone beside it, to compare their sizes.
-->
<script lang="ts">
	import { Button, Kbd, type KbdProps } from '#lib';

	let { withPlainButton = false, ...props }: KbdProps & { withPlainButton?: boolean } = $props();
</script>

<Button>Commands <Kbd {...props} /></Button>
{#if withPlainButton}
	<Button>Plain</Button>
{/if}
