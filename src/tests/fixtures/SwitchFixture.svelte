<!-- Switches rendered side by side, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { Switch, type SwitchProps } from '#lib';

	let {
		label = 'Wi-Fi',
		copies = 1,
		...props
	}: Omit<SwitchProps, 'label'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Switch {label} {...props} />
{/each}
