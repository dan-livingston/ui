<!--
	Pinecone, an issue tracker built from the library's components. Everything the list shows lives
	in the URL's query, so a link, a reload and the back button all keep the view; the issues live in
	memory, so a reload starts them over.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import {
		AlertDialog,
		Button,
		Drawer,
		Kbd,
		SearchField,
		Sidebar,
		Toast,
		WindowSplitter,
		type KbdKey,
		type ToastItem
	} from '@dan-livingston/ui';
	import { choose, savedChoice, type ColorSchemeChoice } from '../../site/color-scheme.ts';
	import CommandPalette from './CommandPalette.svelte';
	import IssueDetail from './IssueDetail.svelte';
	import IssueList from './IssueList.svelte';
	import NewIssueDialog from './NewIssueDialog.svelte';
	import UserMenu from './UserMenu.svelte';
	import { formatView, isApple, parseView, type Issue, type View } from './issues.ts';
	import { IssueStore, setIssueStore } from './store.svelte.ts';

	interface Props {
		/** The app's own URL path, which every link in it starts with. */
		path: string;
		/** The URL's query, such as `?status=todo&issue=CMP-4`. */
		search: string;
		/** The URL of the docs page about the demo. */
		docs: string;
		/** Called with the query to go to; `replace` swaps the history entry rather than adding one. */
		onnavigate: (search: string, replace?: boolean) => void;
	}

	let { path, search, docs, onnavigate }: Props = $props();

	const store = setIssueStore(new IssueStore());

	let view = $derived(parseView(search));
	let openIssue = $derived(store.get(view.issue));

	const hrefFor = (change: Partial<View>) => path + formatView({ ...view, ...change });

	function navigate(change: Partial<View>, replace = false) {
		onnavigate(formatView({ ...view, ...change }), replace);
	}

	// The server can't know the screen's width, so the first render is the narrow layout on every
	// screen and a wide one switches over once mounted, rather than mismatching as it hydrates.
	let mounted = $state(false);
	const wideQuery = new MediaQuery('(width >= 64rem)');
	let wide = $derived(mounted && wideQuery.current);

	let theme: ColorSchemeChoice = $state('system');
	let rightToLeft = $state(false);

	// The server can't know the platform either, so the shortcut shows Ctrl until mounted on an
	// Apple one. The palette opens on both, as `aria-keyshortcuts` says.
	let apple = $state(false);
	const commandsKeys: KbdKey[] = $derived(
		apple ? [{ label: '⌘', name: 'Command' }, 'K'] : ['Ctrl', 'K']
	);

	onMount(() => {
		mounted = true;
		theme = savedChoice();
		apple = isApple(navigator.userAgent);
	});

	function onthemechange(next: ColorSchemeChoice) {
		theme = next;
		choose(next);
	}

	// On the root, not the app's own element: Firefox misplaces a popup whose direction differs from
	// the page's (https://bugzilla.mozilla.org/show_bug.cgi?id=2019601).
	$effect(() => {
		if (!rightToLeft) return;
		document.documentElement.dir = 'rtl';
		return () => document.documentElement.removeAttribute('dir');
	});

	let toasts: ToastItem[] = $state([]);
	let toastCount = 0;
	const notify = (message: string) => toasts.push({ id: `toast-${++toastCount}`, message });

	let sidebarOpen = $state(false);
	let commandsOpen = $state(false);
	let creating = $state(false);
	let selection: string[] = $state([]);

	/** The issues an AlertDialog is asking to delete; empty while it's closed. */
	let deleting: string[] = $state([]);

	async function confirmDelete() {
		const ids = deleting;
		// The dialog closes first, returning focus to what opened it, before that can be deleted.
		deleting = [];
		await tick();
		const wasOpen = view.issue !== undefined && ids.includes(view.issue);
		store.remove(ids);
		selection = selection.filter((id) => !ids.includes(id));
		notify(ids.length === 1 ? `Deleted ${ids[0]}.` : `Deleted ${ids.length} issues.`);
		if (!wasOpen) return;
		navigate({ issue: undefined });
		// The button that opened the dialog went with the issue, so focus goes back to the list.
		await tick();
		document.getElementById('list-heading')?.focus();
	}

	function created(issue: Issue) {
		notify(`Created ${issue.id}.`);
		navigate({ issue: issue.id });
	}

	function markDone(ids: string[]) {
		for (const id of ids) store.update(id, { status: 'done' });
		notify(ids.length === 1 ? `Marked ${ids[0]} as done.` : `Marked ${ids.length} issues as done.`);
		selection = [];
	}

	/** Takes focus to the issue `id`'s details once they show, as following a link to a page would. */
	function focusIssue(id: string) {
		focusOn = id;
	}

	/** The issue whose details take focus once they show. */
	let focusOn: string | undefined;

	$effect(() => {
		if (!view.issue || view.issue !== focusOn) return;
		focusOn = undefined;
		document.getElementById('detail-heading')?.focus();
	});

	/**
	 * Follows a link to another view of the app through `onnavigate`, so the URL changes without a
	 * page load. A link with a modifier key, or to anywhere else, the browser follows itself.
	 */
	function onclick(event: MouseEvent) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
		if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download'))
			return;
		const url = new URL(link.href);
		if (url.origin !== location.origin || url.pathname !== new URL(path, location.href).pathname) {
			return;
		}
		event.preventDefault();
		sidebarOpen = false;
		const next = parseView(url.search);
		// Before navigating: `view` follows the URL, so afterwards it already shows the new issue.
		if (next.issue && next.issue !== view.issue && link.closest('.issue-list')) {
			focusIssue(next.issue);
		}
		onnavigate(formatView(next), false);
	}

	function closeIssue() {
		const id = view.issue;
		navigate({ issue: undefined });
		// The issue's link in the list, where the reader came from.
		void tick().then(() =>
			document.querySelector<HTMLElement>(`.issue-list a[data-issue="${id}"]`)?.focus()
		);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey) {
			event.preventDefault();
			commandsOpen = true;
		}
	}

	function runCommand(value: string) {
		commandsOpen = false;
		const [kind, target] = value.split(':');
		switch (kind) {
			case 'new':
				creating = true;
				break;
			case 'issue':
				navigate({ issue: target });
				focusIssue(target);
				break;
			case 'project':
				navigate({ project: target || undefined, page: 1 });
				break;
			case 'mine':
				navigate({ assignee: store.currentUser, page: 1 });
				break;
			case 'theme':
				onthemechange(target as ColorSchemeChoice);
				break;
			case 'rtl':
				rightToLeft = !rightToLeft;
				break;
		}
	}

	const countIn = (project: string) =>
		store.issues.filter((issue) => issue.project === project).length;
</script>

<svelte:window {onkeydown} />
<!-- On the document, which a link's click reaches whether a mouse or Enter followed it. -->
<svelte:document {onclick} />

<svelte:head>
	<title>{openIssue ? `${openIssue.id} ${openIssue.title} · Pinecone` : 'Pinecone'}</title>
</svelte:head>

<div class="app">
	<Sidebar class="app-sidebar" aria-label="Projects" closeLabel="Close" bind:open={sidebarOpen}>
		{#snippet toggle()}Projects{/snippet}
		<p class="product">Pinecone</p>
		<ul class="nav-list">
			<li>
				<a
					href={hrefFor({ project: undefined, assignee: undefined, issue: undefined, page: 1 })}
					aria-current={!view.project && !view.assignee ? 'page' : undefined}
				>
					All issues <span class="count">{store.issues.length}</span>
				</a>
			</li>
			<li>
				<a
					href={hrefFor({
						project: undefined,
						assignee: store.currentUser,
						issue: undefined,
						page: 1
					})}
					aria-current={!view.project && view.assignee === store.currentUser ? 'page' : undefined}
				>
					Assigned to me
				</a>
			</li>
		</ul>
		<p class="nav-heading" id="projects-heading">Projects</p>
		<ul class="nav-list" aria-labelledby="projects-heading">
			{#each store.projects as project (project.id)}
				<li>
					<a
						href={hrefFor({ project: project.id, assignee: undefined, issue: undefined, page: 1 })}
						aria-current={view.project === project.id && !view.assignee ? 'page' : undefined}
					>
						{project.name} <span class="count">{countIn(project.id)}</span>
					</a>
				</li>
			{/each}
		</ul>
		<p class="nav-footer">
			<!-- A page load, not an in-app link: the docs and the demo don't share their styles. -->
			<a href={docs} data-sveltekit-reload>About this demo</a>
		</p>
	</Sidebar>

	<header class="app-header">
		<SearchField
			class="search"
			label="Search issues"
			labelHidden
			clearLabel="Clear search"
			value={view.query}
			onchange={(query: string) => navigate({ query, page: 1 }, true)}
		/>
		<div class="header-actions">
			<Button onclick={() => (commandsOpen = true)} aria-keyshortcuts="Control+K Meta+K">
				Commands <Kbd keys={commandsKeys} aria-hidden="true" />
			</Button>
			<Button variant="primary" onclick={() => (creating = true)}>New issue</Button>
			<UserMenu {theme} {onthemechange} bind:rightToLeft {docs} />
		</div>
	</header>

	<main class="app-main">
		{#if wide}
			<WindowSplitter class="split" label="Issues" value={55} min={30} max={75}>
				{#snippet primary()}
					<IssueList
						{view}
						{hrefFor}
						{navigate}
						bind:selection
						ondelete={(ids: string[]) => (deleting = ids)}
						ondone={markDone}
					/>
				{/snippet}
				{#snippet secondary()}
					{#if view.issue}
						<section class="detail-pane" aria-labelledby="detail-heading">
							<div class="detail-header">
								<h2 id="detail-heading" tabindex="-1">
									{#if openIssue}
										<span class="issue-id">{openIssue.id}</span>
										{openIssue.title}
									{:else}
										Issue not found
									{/if}
								</h2>
								<Button onclick={closeIssue}>Close</Button>
							</div>
							{#if openIssue}
								{#key openIssue.id}
									<IssueDetail issue={openIssue} ondelete={(id: string) => (deleting = [id])} />
								{/key}
							{:else}
								<p>There's no issue {view.issue}. It may have been deleted.</p>
							{/if}
						</section>
					{:else}
						<p class="no-issue">Choose an issue to see its details.</p>
					{/if}
				{/snippet}
			</WindowSplitter>
		{:else}
			<IssueList
				{view}
				{hrefFor}
				{navigate}
				bind:selection
				ondelete={(ids: string[]) => (deleting = ids)}
				ondone={markDone}
			/>
			<Drawer
				side="end"
				closeLabel="Close"
				open={view.issue !== undefined}
				onopenchange={(open: boolean) => {
					if (!open) navigate({ issue: undefined });
				}}
			>
				{#snippet heading()}
					{#if openIssue}
						<span class="issue-id">{openIssue.id}</span>
						{openIssue.title}
					{:else}
						Issue not found
					{/if}
				{/snippet}
				{#if openIssue}
					{#key openIssue.id}
						<IssueDetail issue={openIssue} ondelete={(id: string) => (deleting = [id])} />
					{/key}
				{:else if view.issue}
					<p>There's no issue {view.issue}. It may have been deleted.</p>
				{/if}
			</Drawer>
		{/if}
	</main>
</div>

<CommandPalette bind:open={commandsOpen} onselect={runCommand} {rightToLeft} />
<NewIssueDialog bind:open={creating} project={view.project} oncreate={created} />
<AlertDialog
	open={deleting.length > 0}
	onopenchange={(open: boolean) => {
		if (!open) deleting = [];
	}}
	description="This can't be undone."
	cancelLabel="Cancel"
>
	{#snippet heading()}
		{deleting.length === 1 ? `Delete ${deleting[0]}?` : `Delete ${deleting.length} issues?`}
	{/snippet}
	{#snippet actions()}
		<Button variant="danger" onclick={confirmDelete}>Delete</Button>
	{/snippet}
</AlertDialog>
<Toast label="Notifications" dismissLabel="Dismiss" bind:toasts />

<style>
	:global(:root) {
		color-scheme: light dark;
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		font-family: system-ui, sans-serif;
		line-height: 1.5;
	}

	:global(body) {
		margin: 0;
	}

	.app {
		display: grid;
		grid-template-areas:
			'sidebar header'
			'main main';
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr);
		block-size: 100dvh;
	}

	.app :global(.app-sidebar) {
		grid-area: sidebar;
		align-self: center;
		padding-inline-start: var(--ui-space-3);
	}

	.app-header {
		grid-area: header;
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--ui-space-3);
		padding-block: var(--ui-space-3);
		padding-inline: var(--ui-space-3);
		border-block-end: var(--ui-border-width) solid var(--ui-color-border);
	}

	.app-header :global(.search) {
		flex: 1 1 12rem;
	}

	/* Wraps on a narrow screen, where the Commands button's shortcut leaves the row too wide. */
	.header-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.app-main {
		grid-area: main;
		overflow: auto;
	}

	.app-main :global(.split) {
		block-size: 100%;
	}

	@media (width >= 48rem) {
		.app {
			grid-template-areas:
				'sidebar header'
				'sidebar main';
			grid-template-columns: 15rem minmax(0, 1fr);
		}

		.app :global(.app-sidebar) {
			align-self: stretch;
			padding-inline-start: 0;
			border-inline-end: var(--ui-border-width) solid var(--ui-color-border);
		}
	}

	.product {
		margin-block: var(--ui-space-2) var(--ui-space-4);
		padding-inline: var(--ui-space-2);
		font-weight: var(--ui-font-weight-heading);
	}

	.nav-heading {
		margin-block: var(--ui-space-4) var(--ui-space-1);
		padding-inline: var(--ui-space-2);
		color: var(--ui-color-fg-muted);
		font-size: 0.75rem;
		font-weight: var(--ui-font-weight-heading);
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	.nav-list {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;

		& a {
			display: flex;
			justify-content: space-between;
			padding-block: var(--ui-space-1);
			padding-inline: var(--ui-space-2);
			border-radius: var(--ui-radius-md);
			color: var(--ui-color-fg);
			text-decoration: none;

			&:hover {
				background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
			}

			&[aria-current='page'] {
				background: color-mix(in oklch, var(--ui-color-accent) 15%, var(--ui-color-bg));
				/* The weight shows the current view in forced colors too, where the background goes. */
				font-weight: var(--ui-font-weight-heading);
			}
		}
	}

	.count {
		color: var(--ui-color-fg-muted);
		font-variant-numeric: tabular-nums;
	}

	.nav-footer {
		margin-block-start: var(--ui-space-8);
		padding-inline: var(--ui-space-2);
		font-size: 0.875rem;

		& a {
			color: var(--ui-color-accent);
		}
	}

	.detail-pane {
		padding: var(--ui-space-4);
	}

	.detail-header {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: var(--ui-space-3);

		& h2 {
			margin: 0;
			font-size: var(--ui-font-size-heading);
		}
	}

	.issue-id {
		display: block;
		color: var(--ui-color-fg-muted);
		font-size: 0.875rem;
		font-weight: normal;
	}

	.no-issue {
		margin: 0;
		padding: var(--ui-space-8);
		color: var(--ui-color-fg-muted);
		text-align: center;
	}
</style>
