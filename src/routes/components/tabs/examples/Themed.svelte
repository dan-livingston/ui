<script lang="ts">
	import { Tabs, type TabsItem } from '@dan-livingston/ui';

	const planets = [
		{ value: 'mercury', label: 'Mercury' },
		{ value: 'venus', label: 'Venus' },
		{ value: 'earth', label: 'Earth' }
	];

	const facts: Record<string, string> = {
		mercury: 'The smallest planet, and the closest to the Sun.',
		venus: 'The hottest planet, under clouds of sulfuric acid.',
		earth: 'The only planet known to hold life.'
	};
</script>

<div class="brand">
	<Tabs label="Planets" tabs={planets}>
		{#snippet panel(planet: TabsItem)}
			{facts[planet.value]}
		{/snippet}
	</Tabs>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
	}
</style>
