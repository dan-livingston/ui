<script lang="ts">
	import { Button, Toast } from '@dan-livingston/ui';
	import { saveDraft } from './drafts.ts';
	import { toaster } from './toaster.ts';
</script>

<Button onclick={saveDraft}>Save draft</Button>
<Toast label="Autosave notifications" dismissLabel="Dismiss" bind:toasts={toaster.toasts} />
