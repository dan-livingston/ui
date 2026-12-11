<script lang="ts">
	import { DatePicker } from '@dan-livingston/ui';
</script>

<DatePicker
	label="Date d’échéance"
	buttonLabel="Choisir une date"
	previousMonthLabel="Mois précédent"
	nextMonthLabel="Mois suivant"
	closeLabel="Annuler"
	locale="fr"
	firstDayOfWeek={1}
	description="Jour, mois et année, au format JJ/MM/AAAA."
	value="2026-03-12"
/>
