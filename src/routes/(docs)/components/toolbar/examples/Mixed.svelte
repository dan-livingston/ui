<script lang="ts">
	import { Button, Select, Toolbar } from '@dan-livingston/ui';

	const fonts = [
		{ value: 'serif', label: 'Serif' },
		{ value: 'sans', label: 'Sans serif' },
		{ value: 'mono', label: 'Monospace' }
	];
</script>

<Toolbar label="Editor">
	<Button pressed={false}>Bold</Button>
	<Button pressed={false}>Italic</Button>
	<a href="#mixed-controls">Help</a>
	<Select label="Font" options={fonts} value="serif" />
	<input aria-label="Find" placeholder="Find" />
</Toolbar>

<style>
	input {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		font: inherit;
	}
</style>
