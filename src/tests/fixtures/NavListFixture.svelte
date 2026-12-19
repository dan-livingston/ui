<!--
	Nav lists whose trailing snippet is switched on with a plain flag, so a server render driven from
	the browser, where props must be serializable, can still give them one. `copies` renders several
	side by side.
-->
<script lang="ts">
	import { NavList, type NavListProps, type NavListSection } from '#lib';
	import { countOf, mailSections } from './mail-sections.js';

	let {
		sections = mailSections,
		counts = false,
		copies = 1,
		...props
	}: Omit<NavListProps, 'sections' | 'trailing'> & {
		sections?: NavListSection[];
		counts?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<NavList {sections} trailing={counts ? countOf : undefined} {...props} />
{/each}
