<script lang="ts">
	import { ScrollRegion } from '@dan-livingston/ui';

	const moons = [
		'Io',
		'Europa',
		'Ganymede',
		'Callisto',
		'Amalthea',
		'Himalia',
		'Elara',
		'Pasiphae',
		'Sinope',
		'Lysithea',
		'Carme',
		'Ananke'
	];
</script>

<ScrollRegion aria-label="Moons of Jupiter" style="max-block-size: 10rem">
	<ol>
		{#each moons as moon (moon)}
			<li>{moon}</li>
		{/each}
	</ol>
</ScrollRegion>
