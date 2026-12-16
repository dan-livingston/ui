<script lang="ts">
	import { RangeCalendar } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<RangeCalendar
		label="الإقامة"
		startLabel="الوصول"
		endLabel="المغادرة"
		previousMonthLabel="الشهر السابق"
		nextMonthLabel="الشهر التالي"
		locale="ar-EG"
		firstDayOfWeek={6}
		value={{ start: '2026-03-12', end: '2026-03-15' }}
	/>
</div>
