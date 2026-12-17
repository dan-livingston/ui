<script lang="ts">
	import { Meter } from '@dan-livingston/ui';

	const used = 40;
	const total = 100;
</script>

<Meter value={used} max={total} label="Storage" valueText="{used} GB of {total} GB" />
