<script lang="ts">
	import { DateRangePicker } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<DateRangePicker
		label="الإقامة"
		startLabel="تاريخ الوصول"
		endLabel="تاريخ المغادرة"
		buttonLabel="اختر التواريخ"
		previousMonthLabel="الشهر السابق"
		nextMonthLabel="الشهر التالي"
		description="اليوم والشهر والسنة، بالصيغة يوم/شهر/سنة."
		locale="ar-EG"
		firstDayOfWeek={6}
		value={{ start: '2026-03-12', end: '2026-03-15' }}
	/>
</div>
