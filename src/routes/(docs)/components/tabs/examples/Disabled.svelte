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

	const tabs = planets.map((planet) => ({ ...planet, disabled: planet.value === 'venus' }));
</script>

<Tabs label="Planets" {tabs}>
	{#snippet panel(planet: TabsItem)}
		{facts[planet.value]}
	{/snippet}
</Tabs>
