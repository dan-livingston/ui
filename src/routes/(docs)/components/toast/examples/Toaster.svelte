<script lang="ts">
	import { Button, Toast } from '@dan-livingston/ui';
	import { toaster } from './toaster.ts';
	import { saveDraft } from './drafts.ts';
</script>

<Button onclick={saveDraft}>Save draft</Button>
<Toast label="Autosave notifications" dismissLabel="Dismiss" bind:toasts={toaster.toasts} />
