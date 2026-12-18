<script lang="ts">
	import { onMount } from 'svelte';
	import { Button, Kbd, type KbdKey } from '@dan-livingston/ui';

	// The server can't know the platform, so it renders the spelling most users see, and the
	// browser switches to Apple's once mounted.
	let apple = $state(false);
	onMount(() => {
		apple = /Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent);
	});

	const keys: KbdKey[] = $derived(apple ? [{ label: '⌘', name: 'Command' }, 'K'] : ['Ctrl', 'K']);
</script>

<Button aria-keyshortcuts="Control+K Meta+K">
	Commands <Kbd {keys} aria-hidden="true" />
</Button>
