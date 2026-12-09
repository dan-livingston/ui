<!-- Picks the site's color scheme: light, dark, or the system's. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { choose, savedChoice, type ColorSchemeChoice } from './color-scheme.ts';

	const choices: { value: ColorSchemeChoice; label: string }[] = [
		{ value: 'system', label: 'System' },
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' }
	];

	// The server can't know the saved choice, so it renders System and the browser catches up.
	let choice: ColorSchemeChoice = $state('system');
	onMount(() => (choice = savedChoice()));
</script>

<label class="theme-toggle">
	Theme
	<select bind:value={choice} onchange={() => choose(choice)}>
		{#each choices as { value, label } (value)}
			<option {value}>{label}</option>
		{/each}
	</select>
</label>
