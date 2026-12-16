<!-- The issues in the current view: its filters, a page of the table, and actions on the selection. -->
<script lang="ts">
	import {
		Avatar,
		Breadcrumb,
		Button,
		Checkbox,
		Combobox,
		Pagination,
		Select,
		Table,
		Toolbar,
		type TableColumn,
		type TableSort
	} from '@dan-livingston/ui';
	import {
		compareIssues,
		filterIssues,
		pageCount,
		pageOf,
		priorities,
		priorityLabel,
		sortIssues,
		statuses,
		statusLabel,
		timeAgo,
		type Issue,
		type Priority,
		type SortColumn,
		type Status,
		type View
	} from './issues.ts';
	import { getIssueStore } from './store.svelte.ts';

	interface Props {
		view: View;
		/** The URL of the view with `change` applied. */
		hrefFor: (change: Partial<View>) => string;
		navigate: (change: Partial<View>, replace?: boolean) => void;
		/** The ids of the selected issues. */
		selection: string[];
		ondelete: (ids: string[]) => void;
		ondone: (ids: string[]) => void;
	}

	let { view, hrefFor, navigate, selection = $bindable(), ondelete, ondone }: Props = $props();

	const store = getIssueStore();

	const any = 'any';

	let title = $derived(store.projectName(view.project) ?? 'All issues');
	let matching = $derived(sortIssues(filterIssues(store.issues, view), view.sort, store.people));
	let pages = $derived(pageCount(matching.length));
	let shown = $derived(pageOf(matching, view.page));
	let filtered = $derived(Boolean(view.status || view.priority || view.assignee || view.query));

	// The table sorts the page it's given with the same comparisons, so its order matches the list's.
	const column = (key: SortColumn, label: string): TableColumn<Issue> => ({
		key,
		label,
		sortable: true,
		compare: compareIssues(key, store.people)
	});
	const columns = [
		column('id', 'Issue'),
		column('title', 'Title'),
		column('status', 'Status'),
		column('priority', 'Priority'),
		column('assignee', 'Assignee'),
		column('updated', 'Updated')
	];

	let shownIds = $derived(shown.map((issue) => issue.id));
	let selectedHere = $derived(shownIds.filter((id) => selection.includes(id)));

	function select(id: string, checked: boolean) {
		selection = checked ? [...selection, id] : selection.filter((other) => other !== id);
	}

	function selectPage(checked: boolean) {
		const others = selection.filter((id) => !shownIds.includes(id));
		selection = checked ? [...others, ...shownIds] : others;
	}

	const filterOptions = <T extends string>(
		label: string,
		options: readonly { value: T; label: string }[]
	) => [{ value: any, label }, ...options];
</script>

<div class="issue-list">
	<Breadcrumb
		label="Breadcrumb"
		items={[
			{ label: 'Pinecone', href: hrefFor({ project: undefined, issue: undefined, page: 1 }) },
			{ label: title, href: hrefFor({ issue: undefined }) }
		]}
	/>
	<h1 id="list-heading" tabindex="-1">{title}</h1>

	<Toolbar class="filters" label="Filters">
		<Select
			label="Status"
			options={filterOptions('Any status', statuses)}
			value={view.status ?? any}
			onchange={(value: string | undefined) =>
				navigate({ status: value === any ? undefined : (value as Status), page: 1 })}
		/>
		<Select
			label="Priority"
			options={filterOptions('Any priority', priorities)}
			value={view.priority ?? any}
			onchange={(value: string | undefined) =>
				navigate({ priority: value === any ? undefined : (value as Priority), page: 1 })}
		/>
		<Combobox
			label="Assignee"
			placeholder="Anyone"
			options={[{ value: 'none', label: 'Unassigned' }, ...store.personOptions]}
			value={view.assignee}
			onchange={(assignee: string | undefined) => navigate({ assignee, page: 1 })}
		/>
		<Button
			disabled={!filtered}
			onclick={() =>
				navigate({
					status: undefined,
					priority: undefined,
					assignee: undefined,
					query: '',
					page: 1
				})}
		>
			Clear filters
		</Button>
	</Toolbar>

	<Toolbar class="bulk" label="Selected issues">
		<Checkbox
			label="Select this page"
			checked={shown.length > 0 && selectedHere.length === shown.length}
			indeterminate={selectedHere.length > 0 && selectedHere.length < shown.length}
			disabled={shown.length === 0}
			onchange={selectPage}
		/>
		<span class="selected-count" role="status">
			{selection.length === 0 ? '' : `${selection.length} selected`}
		</span>
		<Button disabled={selection.length === 0} onclick={() => ondone(selection)}>
			Mark as done
		</Button>
		<Button disabled={selection.length === 0} onclick={() => ondelete(selection)}>Delete</Button>
	</Toolbar>

	<!-- Narrow screens scroll the table sideways; the tab stop lets a keyboard do it too. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-scroll" role="region" aria-labelledby="list-heading" tabindex="0">
		<Table
			{columns}
			rows={shown}
			rowHeader="title"
			aria-labelledby="list-heading"
			sort={view.sort}
			onsortchange={(sort: TableSort) => navigate({ sort: sort as View['sort'], page: 1 })}
		>
			{#snippet cell(issue: Issue, { key }: TableColumn<Issue>)}
				{#if key === 'id'}
					<Checkbox
						label={issue.id}
						checked={selection.includes(issue.id)}
						onchange={(checked: boolean) => select(issue.id, checked)}
					/>
				{:else if key === 'title'}
					<a
						href={hrefFor({ issue: issue.id })}
						data-issue={issue.id}
						aria-current={view.issue === issue.id ? 'true' : undefined}
					>
						{issue.title}
					</a>
				{:else if key === 'status'}
					{statusLabel(issue.status)}
				{:else if key === 'priority'}
					{priorityLabel(issue.priority)}
				{:else if key === 'assignee'}
					{@const name = store.personName(issue.assignee)}
					{#if name}
						<span class="person"><Avatar {name} decorative />{name}</span>
					{:else}
						<span class="muted">Unassigned</span>
					{/if}
				{:else if key === 'updated'}
					<time datetime={issue.updated}>{timeAgo(issue.updated, store.now)}</time>
				{/if}
			{/snippet}
			{#snippet empty()}
				{filtered ? 'No issues match these filters.' : 'No issues yet.'}
			{/snippet}
		</Table>
	</div>

	{#if pages > 1}
		<Pagination
			label="Pages"
			previousLabel="Previous page"
			nextLabel="Next page"
			pageLabel={(page: string) => `Page ${page}`}
			count={pages}
			page={Math.min(view.page, pages)}
			href={(page: number) => hrefFor({ page })}
		/>
	{/if}
</div>

<style>
	.issue-list {
		display: grid;
		gap: var(--ui-space-4);
		align-content: start;
		padding: var(--ui-space-4);
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
	}

	.issue-list :global(:is(.filters, .bulk)) {
		flex-wrap: wrap;
		align-items: end;
	}

	.table-scroll {
		overflow-inline: auto;
	}

	.selected-count {
		color: var(--ui-color-fg-muted);
		font-size: 0.875rem;
	}

	a {
		color: var(--ui-color-accent);

		&[aria-current='true'] {
			font-weight: var(--ui-font-weight-heading);
		}
	}

	.person {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
		white-space: nowrap;
	}

	.muted {
		color: var(--ui-color-fg-muted);
	}

	time {
		white-space: nowrap;
	}
</style>
