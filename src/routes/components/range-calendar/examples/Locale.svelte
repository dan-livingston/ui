<script lang="ts">
	import { RangeCalendar } from '@dan-livingston/ui';
</script>

<RangeCalendar
	label="Séjour"
	startLabel="Arrivée"
	endLabel="Départ"
	previousMonthLabel="Mois précédent"
	nextMonthLabel="Mois suivant"
	locale="fr"
	firstDayOfWeek={1}
	value={{ start: '2026-03-12', end: '2026-03-15' }}
/>
