<script lang="ts">
	import { Tabs, type TabsItem } from '@dan-livingston/ui';

	const planets = [
		{ value: 'mercury', label: 'عطارد' },
		{ value: 'venus', label: 'الزهرة' },
		{ value: 'earth', label: 'الأرض' }
	];
</script>

<div dir="rtl" lang="ar">
	<Tabs label="الكواكب" tabs={planets}>
		{#snippet panel(planet: TabsItem)}
			{planet.label}
		{/snippet}
	</Tabs>
</div>
