<!--
	A card for each component page, with its hero example live. Built from the files, as the sidebar
	is, so a new component's page adds its card.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import { resolve } from '$app/paths';
	import { componentOfPage } from './pages.ts';
	import { titleOf, type PageData } from './nav.ts';

	// `*` stands for the `(docs)` group: a glob reads parentheses as a pattern, so they can't be written.
	const pages = import.meta.glob<PageData>('/src/routes/*/components/*/+page.md', {
		query: '?data',
		eager: true
	});
	const heroes = import.meta.glob<Component>('/src/routes/*/components/*/examples/Basic.svelte', {
		import: 'default',
		eager: true
	});

	const cards = Object.entries(pages)
		.map(([file, page]) => {
			const folder = componentOfPage(file)!;
			const hero = heroes[`/src/routes/(docs)/components/${folder}/examples/Basic.svelte`];
			if (!hero) throw new Error(`${file} needs its hero example in examples/Basic.svelte`);
			return { folder, title: titleOf(page) ?? folder, hero };
		})
		.sort((a, b) => a.title.localeCompare(b.title));
</script>

<div class="component-grid">
	{#each cards as card (card.folder)}
		<section class="component-card" aria-labelledby="card-{card.folder}">
			<h3 id="card-{card.folder}">
				<a href={resolve(`/(docs)/components/${card.folder}` as '/(docs)')}>{card.title}</a>
			</h3>
			<div class="component-card-demo"><card.hero /></div>
		</section>
	{/each}
</div>
