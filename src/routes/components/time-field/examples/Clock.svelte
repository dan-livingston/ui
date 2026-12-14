<script lang="ts">
	import { TimeField } from '@dan-livingston/ui';
</script>

<div class="fields">
	<TimeField label="Beginn" value="14:30" locale="de" />
	<TimeField label="Start (24-hour)" value="14:30" locale="en-US-u-hc-h23" />
	<TimeField label="시작" value="14:30" locale="ko" />
</div>

<style>
	.fields {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>
