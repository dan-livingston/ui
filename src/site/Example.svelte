<!-- A live example with its source, in Preview and Code tabs. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import { Tabs, type TabsItem } from '@dan-livingston/ui';
	import CodeBlock from './CodeBlock.svelte';
	import type { HighlightedFile } from './vite/examples.ts';

	interface Props {
		/** An `?example` import of the example's file. */
		example: HighlightedFile & { component: Component; modules: HighlightedFile[] };
		/** Names the example's tabs, such as "Basic example". */
		label: string;
	}

	let { example, label }: Props = $props();

	const tabs = [
		{ value: 'preview', label: 'Preview' },
		{ value: 'code', label: 'Code' }
	];
</script>

{#snippet code(file: HighlightedFile, title?: string)}
	<CodeBlock code={file.source} lang={file.name.split('.').pop()} {title}>
		<!-- Highlighted at build time by mdsvex's highlighter, which escapes the source. -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html file.html}
	</CodeBlock>
{/snippet}

<Tabs class="example" {label} {tabs}>
	{#snippet panel(tab: TabsItem)}
		{#if tab.value === 'preview'}
			<div class="example-preview"><example.component /></div>
		{:else}
			<!-- The component's own file is titled only beside its modules, which need telling apart. -->
			{@render code(example, example.modules.length ? example.name : undefined)}
			{#each example.modules as module (module.name)}
				{@render code(module, module.name)}
			{/each}
		{/if}
	{/snippet}
</Tabs>
