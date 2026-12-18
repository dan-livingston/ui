<!--
	A contact form's fields in a FieldGroup, as a page would place them. `withActions` adds Cancel
	and Send after them, `wideMessage` spans the message across the row, and `copies` renders several
	groups, so a server render can show two instances.
-->
<script lang="ts">
	import { Button, FieldGroup, TextArea, TextField, type FieldGroupProps } from '#lib';

	let {
		copies = 1,
		withActions = false,
		wideMessage = false,
		...props
	}: Omit<FieldGroupProps, 'ref' | 'children' | 'actions'> & {
		copies?: number;
		withActions?: boolean;
		wideMessage?: boolean;
	} = $props();
</script>

{#snippet buttons()}
	<Button>Cancel</Button>
	<Button type="submit">Send</Button>
{/snippet}

{#each { length: copies }, copy (copy)}
	<FieldGroup {...props} actions={withActions ? buttons : undefined}>
		<TextField label="Name" />
		<TextField label="Email" type="email" />
		<TextArea label="Message" style={wideMessage ? 'grid-column: 1 / -1' : undefined} />
	</FieldGroup>
{/each}
