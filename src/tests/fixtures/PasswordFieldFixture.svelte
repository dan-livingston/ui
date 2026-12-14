<!--
	Password fields rendered one after another, `copies` of them, so a server render can show two
	instances.
-->
<script lang="ts">
	import { PasswordField, type PasswordFieldProps } from '#lib';

	let {
		label = 'Password',
		copies = 1,
		...props
	}: Omit<PasswordFieldProps, 'label'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<PasswordField {label} {...props} />
{/each}
