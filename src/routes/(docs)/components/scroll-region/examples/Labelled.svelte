<script lang="ts">
	import { ScrollRegion } from '@dan-livingston/ui';
</script>

<h3 id="planets-heading">Inner planets</h3>
<ScrollRegion aria-labelledby="planets-heading">
	<table>
		<thead>
			<tr>
				<th scope="col">Planet</th>
				<th scope="col">Moons</th>
				<th scope="col">Radius (km)</th>
				<th scope="col">Distance from the Sun (million km)</th>
				<th scope="col">Length of day (hours)</th>
			</tr>
		</thead>
		<tbody>
			<tr><th scope="row">Mercury</th><td>0</td><td>2440</td><td>57.9</td><td>4222.6</td></tr>
			<tr><th scope="row">Venus</th><td>0</td><td>6052</td><td>108.2</td><td>2802</td></tr>
			<tr><th scope="row">Earth</th><td>1</td><td>6371</td><td>149.6</td><td>24</td></tr>
			<tr><th scope="row">Mars</th><td>2</td><td>3390</td><td>228</td><td>24.7</td></tr>
		</tbody>
	</table>
</ScrollRegion>

<style>
	h3 {
		margin-block: 0 var(--ui-space-2);
	}

	table {
		white-space: nowrap;
		border-collapse: collapse;
	}

	th,
	td {
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-3);
		text-align: start;
	}
</style>
