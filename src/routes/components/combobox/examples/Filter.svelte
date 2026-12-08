<script lang="ts">
	import { Combobox, type ComboboxFilter } from '@dan-livingston/ui';

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'apricot', label: 'Apricot' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'cherry', label: 'Cherry' },
		{ value: 'grape', label: 'Grape' },
		{ value: 'mango', label: 'Mango' }
	];

	const startsWith: ComboboxFilter = (option, query) =>
		option.label.toLocaleLowerCase().startsWith(query.trim().toLocaleLowerCase());
</script>

<Combobox label="Fruit" options={fruits} filter={startsWith} />
