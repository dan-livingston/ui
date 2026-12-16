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

<Tabs label="Planets" tabs={planets} orientation="vertical">
	{#snippet panel(planet: TabsItem)}
		{facts[planet.value]}
	{/snippet}
</Tabs>
