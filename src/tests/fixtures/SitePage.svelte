<!-- A docs page inside the site's layout, as the route renders it. -->
<script lang="ts">
	import type { Component } from 'svelte';
	import Layout from '../../routes/(docs)/+layout.svelte';

	let { page }: { page: Component } = $props();
</script>

<Layout>
	{@const Page = page}
	<Page />
</Layout>
