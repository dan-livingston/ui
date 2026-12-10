<script lang="ts">
	import { Slider } from '@dan-livingston/ui';

	const percent = (value: number) => `${value.toLocaleString('ar-EG')}٪`;
</script>

<div dir="rtl" lang="ar">
	<Slider label="مستوى الصوت" value={40} valueText={percent} />
</div>
