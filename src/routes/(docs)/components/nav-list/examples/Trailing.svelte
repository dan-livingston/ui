<script lang="ts">
	import { NavList, Sidebar, type NavListLink, type NavListSection } from '@dan-livingston/ui';

	interface IssueLink extends NavListLink {
		count: number;
	}

	const sections: NavListSection<IssueLink>[] = [
		{
			links: [
				{ label: 'All issues', href: 'https://example.com/issues', count: 29 },
				{ label: 'Assigned to me', href: 'https://example.com/issues/mine', count: 4 }
			]
		},
		{
			heading: 'Projects',
			links: [
				{ label: 'Compiler', href: 'https://example.com/projects/compiler', count: 11 },
				{ label: 'Tooling', href: 'https://example.com/projects/tooling', count: 6 }
			]
		}
	];
</script>

<Sidebar aria-label="Issues">
	{#snippet toggle()}
		Projects
	{/snippet}
	<NavList {sections} current="https://example.com/issues">
		{#snippet trailing(link: IssueLink)}
			{link.count}
		{/snippet}
	</NavList>
</Sidebar>
