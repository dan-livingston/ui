<!-- Picks the site's color scheme: light, dark, or the system's. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { createColorScheme, isColorSchemeChoice, Select } from '@dan-livingston/ui';

	const choices = [
		{ value: 'system', label: 'System' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	];

	const scheme = createColorScheme();
	onMount(() => scheme.restore());
</script>

<Select
	class="theme-toggle"
	label="Theme"
	options={choices}
	bind:value={
		() => scheme.choice,
		(next) => {
			if (isColorSchemeChoice(next)) scheme.choice = next;
		}
	}
/>
