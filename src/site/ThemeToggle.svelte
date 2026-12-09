<!-- Picks the site's color scheme: light, dark, or the system's. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Select } from '@dan-livingston/ui';
	import { choose, isChoice, savedChoice } from './color-scheme.ts';

	const choices = [
		{ value: 'system', label: 'System' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	];

	// The server can't know the saved choice, so it renders System and the browser catches up.
	let choice: string | undefined = $state('system');
	onMount(() => (choice = savedChoice()));

	function onchange(next: string | undefined) {
		if (isChoice(next)) choose(next);
	}
</script>

<Select class="theme-toggle" label="Theme" options={choices} bind:value={choice} {onchange} />
