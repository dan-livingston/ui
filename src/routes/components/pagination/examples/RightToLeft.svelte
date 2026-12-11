<script lang="ts">
	import { Pagination } from '@dan-livingston/ui';

	let page = $state(12);
</script>

<div dir="rtl" lang="ar">
	<Pagination
		bind:page
		count={20}
		locale="ar-EG"
		label="ترقيم الصفحات"
		previousLabel="السابق"
		nextLabel="التالي"
		pageLabel={(number) => `الصفحة ${number}`}
	/>
</div>
