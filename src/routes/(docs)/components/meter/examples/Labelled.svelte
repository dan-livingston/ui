<script lang="ts">
	import { Meter } from '@dan-livingston/ui';
</script>

<h3 id="battery">Battery</h3>
<Meter value={72} aria-labelledby="battery" />
<Meter value={18} aria-label="Headphones battery" />

<style>
	h3 {
		margin: 0;
	}
</style>
