<script lang="ts">
	import { Slider } from '@dan-livingston/ui';

	const price = (value: number) => `$${value}`;
</script>

<Slider label="Maximum price" value={40} max={200} valueText={price} />
