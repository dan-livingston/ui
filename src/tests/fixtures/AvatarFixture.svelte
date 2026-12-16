<!-- Avatars rendered side by side, `copies` of them, so a server render can show two instances. -->
<script lang="ts">
	import { Avatar, type AvatarProps } from '#lib';

	let {
		name = 'Ada Lovelace',
		copies = 1,
		...props
	}: Omit<AvatarProps, 'name' | 'ref'> & { name?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Avatar {name} {...props} />
{/each}
