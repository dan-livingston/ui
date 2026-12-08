<!-- A live example with its source, in Preview and Code tabs. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import { Tabs, type TabsItem } from '@dan-livingston/ui';
	import CodeBlock from './CodeBlock.svelte';

	interface Props {
		/** An `?example` import of the example's file. */
		example: { component: Component; source: string; html: string };
		/** Names the example's tabs, such as "Basic example". */
		label: string;
	}

	let { example, label }: Props = $props();

	const tabs = [
		{ value: 'preview', label: 'Preview' },
		{ value: 'code', label: 'Code' }
	];
</script>

<Tabs class="example" {label} {tabs}>
	{#snippet panel(tab: TabsItem)}
		{#if tab.value === 'preview'}
			<div class="example-preview"><example.component /></div>
		{:else}
			<CodeBlock code={example.source} lang="svelte">
				<!-- Highlighted at build time by mdsvex's highlighter, which escapes the source. -->
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html example.html}
			</CodeBlock>
		{/if}
	{/snippet}
</Tabs>
