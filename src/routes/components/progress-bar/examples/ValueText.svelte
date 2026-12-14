<script lang="ts">
	import { ProgressBar } from '@dan-livingston/ui';

	const done = 3;
	const total = 8;
</script>

<ProgressBar value={done} max={total} label="Uploading" valueText="{done} of {total} files" />
