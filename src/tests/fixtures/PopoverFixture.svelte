<!--
	Popovers whose trigger, heading and content are plain text, with a field and a button in the
	content unless `textOnly` is set, and a second popover nested in it when `nested` is, so a server render driven from the browser, where props must be
	serializable, can still give them snippets. `withHeading` adds the heading. `copies` renders
	several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Popover, type PopoverProps } from '#lib';

	let {
		triggerText = 'Share',
		headingText = 'Share file',
		withHeading = false,
		textOnly = false,
		nested = false,
		copies = 1,
		open = $bindable(false),
		...props
	}: Omit<PopoverProps, 'trigger' | 'heading' | 'children'> & {
		triggerText?: string;
		headingText?: string;
		withHeading?: boolean;
		textOnly?: boolean;
		nested?: boolean;
		copies?: number;
	} = $props();
</script>

{#snippet trigger()}
	{triggerText}
{/snippet}

{#snippet details()}
	Details
{/snippet}

{#snippet heading()}
	{headingText}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Popover {...props} bind:open {trigger} heading={withHeading ? heading : undefined}>
		<p>Anyone with the link can view.</p>
		{#if !textOnly}
			<label>Email <input type="email" /></label>
			<button type="button">Invite</button>
		{/if}
		{#if nested}
			<Popover trigger={details}>Only people you invite can edit.</Popover>
		{/if}
	</Popover>
{/each}
