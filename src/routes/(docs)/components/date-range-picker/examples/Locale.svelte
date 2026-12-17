<script lang="ts">
	import { DateRangePicker } from '@dan-livingston/ui';
</script>

<DateRangePicker
	label="Séjour"
	startLabel="Arrivée"
	endLabel="Départ"
	buttonLabel="Choisir les dates"
	previousMonthLabel="Mois précédent"
	nextMonthLabel="Mois suivant"
	closeLabel="Annuler"
	locale="fr"
	firstDayOfWeek={1}
	description="Jour, mois et année, au format JJ/MM/AAAA."
	value={{ start: '2026-03-12', end: '2026-03-15' }}
/>
