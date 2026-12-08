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

<Tabs label="Planets" tabs={planets}>
	{#snippet tab(planet: TabsItem)}
		<span class="tab">
			<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
				<circle cx="8" cy="8" r="5" />
			</svg>
			{planet.label}
		</span>
	{/snippet}
	{#snippet panel(planet: TabsItem)}
		{facts[planet.value]}
	{/snippet}
</Tabs>

<style>
	.tab {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
