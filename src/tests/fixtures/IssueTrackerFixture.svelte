<!-- The issue tracker demo, with its URL's query held in state as a router would hold it. -->
<script lang="ts">
	import App from '../../demos/issue-tracker/App.svelte';

	interface Props {
		search?: string;
		onnavigate?: (search: string, replace?: boolean) => void;
	}

	let { search = $bindable(''), onnavigate }: Props = $props();
</script>

<App
	path="/demos/issue-tracker/app"
	docs="/demos/issue-tracker"
	{search}
	onnavigate={(next: string, replace?: boolean) => {
		search = next;
		onnavigate?.(next, replace);
	}}
/>
