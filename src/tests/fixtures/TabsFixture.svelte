<!--
	Tabs whose snippets are plain text, switched on by flags, so a server render driven from the
	browser, where props must be serializable, can still cover them. Each panel reads "<label> panel".
	`copies` renders several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Tabs, type TabsItem, type TabsProps } from '#lib';

	let {
		withTab = false,
		copies = 1,
		...props
	}: Omit<TabsProps, 'tab' | 'panel'> & { withTab?: boolean; copies?: number } = $props();
</script>

{#snippet tab(item: TabsItem)}
	<strong>{item.label}</strong>
{/snippet}

{#snippet panel(item: TabsItem)}
	{item.label} panel
{/snippet}

{#each { length: copies }, copy (copy)}
	<Tabs {...props} tab={withTab ? tab : undefined} {panel} />
{/each}
