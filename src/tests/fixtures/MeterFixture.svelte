<!-- Meters rendered side by side, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { Meter, type MeterProps } from '#lib';

	let {
		value = 40,
		copies = 1,
		...props
	}: Omit<MeterProps, 'value'> & { value?: number; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Meter {value} {...props} />
{/each}
