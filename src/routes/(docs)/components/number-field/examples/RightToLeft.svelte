<script lang="ts">
	import { NumberField } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<NumberField
		label="الكمية"
		value={3}
		min={1}
		max={9}
		description="تسع تذاكر كحد أقصى."
		decrementLabel="أقل"
		incrementLabel="أكثر"
	/>
</div>
