<!-- An issue's fields, its description, and its comments and activity, all editable in place. -->
<script lang="ts">
	import {
		Avatar,
		Button,
		Combobox,
		DatePicker,
		Feed,
		MenuButton,
		Select,
		Tabs,
		TextArea,
		type FeedArticleIds,
		type FeedItem
	} from '@dan-livingston/ui';
	import {
		isPriority,
		isStatus,
		priorities,
		statuses,
		timeAgo,
		type Comment,
		type Issue
	} from './issues.ts';
	import { getIssueStore } from './store.svelte.ts';

	interface Props {
		issue: Issue;
		ondelete: (id: string) => void;
	}

	let { issue, ondelete }: Props = $props();

	const store = getIssueStore();

	// Edited apart from the issue, so a half-written description isn't saved as it's typed; saving
	// it sets it again from the issue. The parent keys this component by the issue, so a draft never
	// carries over to another one.
	let description = $derived(issue.description);
	let comment = $state('');

	let tab = $state('comments');

	let labelNames = $derived(
		store.labels.filter((label) => issue.labels.includes(label.id)).map((label) => label.name)
	);

	type CommentItem = Comment & FeedItem;
	let comments: CommentItem[] = $derived(
		issue.comments.toReversed().map((entry) => ({ ...entry, value: entry.id }))
	);

	function saveDescription(event: SubmitEvent) {
		event.preventDefault();
		store.update(issue.id, { description: description.trim() });
	}

	function addComment(event: SubmitEvent) {
		event.preventDefault();
		store.comment(issue.id, comment);
		comment = '';
	}
</script>

<div class="detail">
	<div class="fields">
		<Select
			label="Status"
			options={[...statuses]}
			value={issue.status}
			onchange={(value: string | undefined) => {
				if (isStatus(value)) store.update(issue.id, { status: value });
			}}
		/>
		<Select
			label="Priority"
			options={[...priorities]}
			value={issue.priority}
			onchange={(value: string | undefined) => {
				if (isPriority(value)) store.update(issue.id, { priority: value });
			}}
		/>
		<Combobox
			label="Assignee"
			placeholder="Unassigned"
			options={store.personOptions}
			value={issue.assignee}
			onchange={(assignee: string | undefined) => store.update(issue.id, { assignee })}
		/>
		<DatePicker
			label="Due date"
			buttonLabel="Choose a due date"
			changeButtonLabel={(date: string) => `Change the due date, ${date}`}
			previousMonthLabel="Previous month"
			nextMonthLabel="Next month"
			closeLabel="Close"
			locale="en"
			value={issue.due}
			onchange={(due: string | undefined) => store.update(issue.id, { due })}
		/>
		<div class="labels">
			<MenuButton
				items={store.labels.map((label) => ({
					type: 'checkbox' as const,
					value: label.id,
					label: label.name
				}))}
				checked={issue.labels}
				oncheckedchange={(labels: string[]) => store.update(issue.id, { labels })}
			>
				Labels
			</MenuButton>
			<p class="label-names">{labelNames.length ? labelNames.join(', ') : 'No labels'}</p>
		</div>
	</div>

	<form class="description" onsubmit={saveDescription}>
		<TextArea class="wide" label="Description" bind:value={description} />
		<Button type="submit" disabled={description.trim() === issue.description}>
			Save description
		</Button>
	</form>

	<Tabs
		label="Discussion"
		tabs={[
			{ value: 'comments', label: `Comments (${issue.comments.length})` },
			{ value: 'activity', label: 'Activity' }
		]}
		bind:value={tab}
	>
		{#snippet panel({ value })}
			{#if value === 'comments'}
				<form class="new-comment" onsubmit={addComment}>
					<TextArea class="wide" label="Add a comment" bind:value={comment} />
					<Button type="submit" disabled={!comment.trim()}>Comment</Button>
				</form>
				{#if comments.length > 0}
					<Feed label="Comments" items={comments} total={comments.length}>
						{#snippet article(entry: CommentItem, ids: FeedArticleIds)}
							{@const author = store.personName(entry.author) ?? entry.author}
							<div class="comment">
								<Avatar name={author} decorative />
								<div>
									<p class="comment-meta" id={ids.label}>
										{author},
										<time datetime={entry.created}>{timeAgo(entry.created, store.now)}</time>
									</p>
									<p class="comment-body" id={ids.description}>{entry.body}</p>
								</div>
							</div>
						{/snippet}
					</Feed>
				{:else}
					<p class="muted">No comments yet.</p>
				{/if}
			{:else}
				<ol class="activity">
					{#each issue.activity.toReversed() as entry (entry.id)}
						<li>
							<span>{`${store.personName(entry.actor)} ${entry.text}`}</span>
							<time class="muted" datetime={entry.at}>{timeAgo(entry.at, store.now)}</time>
						</li>
					{/each}
				</ol>
			{/if}
		{/snippet}
	</Tabs>

	<div class="danger">
		<Button onclick={() => ondelete(issue.id)}>Delete issue</Button>
	</div>
</div>

<style>
	.detail {
		display: grid;
		gap: var(--ui-space-8);
		margin-block-start: var(--ui-space-4);
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		align-items: end;
		gap: var(--ui-space-4);
	}

	.labels {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.label-names {
		margin: 0;
		color: var(--ui-color-fg-muted);
		font-size: 0.875rem;
	}

	:is(.description, .new-comment) {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-2);

		& :global(.wide) {
			inline-size: 100%;
		}
	}

	.new-comment {
		margin-block-end: var(--ui-space-4);
	}

	.comment {
		display: flex;
		gap: var(--ui-space-3);
		padding-block: var(--ui-space-2);
	}

	.comment-meta {
		margin: 0;
		font-weight: var(--ui-font-weight-heading);

		& time {
			color: var(--ui-color-fg-muted);
			font-weight: normal;
		}
	}

	.comment-body {
		margin-block: var(--ui-space-1) 0;
	}

	.activity {
		display: grid;
		gap: var(--ui-space-2);
		margin: 0;
		padding-inline-start: var(--ui-space-4);
	}

	.muted {
		color: var(--ui-color-fg-muted);
	}

	.danger {
		padding-block-start: var(--ui-space-4);
		border-block-start: var(--ui-border-width) solid var(--ui-color-border);
	}
</style>
