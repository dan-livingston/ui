<!-- The issue tracker demo, full screen: the (demos) group keeps it out of the docs' layout. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import App from '../../../../../demos/issue-tracker/App.svelte';

	const path = resolve('/(demos)/demos/issue-tracker/app');
	const docs = resolve('/(docs)/demos/issue-tracker');

	// A prerendered page has no query on the server, so the app starts on the plain list and reads
	// the URL's query once it's in the browser.
	let mounted = $state(false);
	onMount(() => (mounted = true));
	let search = $derived(mounted ? page.url.search : '');

	function onnavigate(next: string, replace = false) {
		// `path` is resolved above; the query after it isn't part of a route.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(path + next, { replace, reset: false });
	}
</script>

<App {path} {search} {docs} {onnavigate} />
