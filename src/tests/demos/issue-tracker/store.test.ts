import { describe, expect, it } from 'vitest';
import { now } from '../../../demos/issue-tracker/fixtures.ts';
import { IssueStore } from '../../../demos/issue-tracker/store.svelte.ts';

const draft = {
	project: 'docs',
	title: '  Dark mode toggle  ',
	description: 'Remember the choice.',
	status: 'todo',
	priority: 'medium',
	assignee: 'jun'
} as const;

describe('IssueStore', () => {
	it('starts from the fixtures, apart from any other store', () => {
		const one = new IssueStore();
		const other = new IssueStore();
		one.remove(['CMP-1']);
		expect(one.get('CMP-1')).toBeUndefined();
		expect(other.get('CMP-1')).toBeDefined();
	});

	it('creates an issue with the next id in its project, a trimmed title, and an opening entry', () => {
		const store = new IssueStore();
		const issue = store.create(draft);
		expect(issue).toMatchObject({
			id: 'DOC-9',
			project: 'docs',
			title: 'Dark mode toggle',
			description: 'Remember the choice.',
			assignee: 'jun',
			created: now.toISOString(),
			updated: now.toISOString(),
			comments: []
		});
		expect(issue.activity.map((entry) => entry.text)).toEqual(['opened the issue']);
		expect(store.get('DOC-9')).toBe(issue);
	});

	it('records each changed field in the activity, and the time of the change', () => {
		const store = new IssueStore();
		store.update('CMP-7', {
			status: 'todo',
			priority: 'urgent',
			assignee: 'priya',
			due: '2026-04-01'
		});
		const issue = store.get('CMP-7')!;
		expect(issue).toMatchObject({ status: 'todo', priority: 'urgent', assignee: 'priya' });
		expect(issue.updated).toBe(now.toISOString());
		expect(issue.activity.slice(1).map((entry) => [entry.actor, entry.text])).toEqual([
			['maya', 'set the status to To do'],
			['maya', 'set the priority to Urgent'],
			['maya', 'assigned Priya Raman'],
			['maya', 'set the due date to 2026-04-01']
		]);
	});

	it('records clearing the assignee and due date', () => {
		const store = new IssueStore();
		store.update('CMP-5', { assignee: undefined, due: undefined });
		expect(
			store
				.get('CMP-5')!
				.activity.slice(1)
				.map((entry) => entry.text)
		).toEqual(['removed the assignee', 'removed the due date']);
	});

	it('changes nothing for a change to the values an issue already has', () => {
		const store = new IssueStore();
		const before = store.get('CMP-5')!.updated;
		store.update('CMP-5', { status: 'in-progress' });
		expect(store.get('CMP-5')!.updated).toBe(before);
		expect(store.get('CMP-5')!.activity).toHaveLength(1);
	});

	it('adds a trimmed comment from the current person, and ignores an empty one', () => {
		const store = new IssueStore();
		store.comment('CMP-7', '  Agreed.  ');
		store.comment('CMP-7', '   ');
		expect(store.get('CMP-7')!.comments).toEqual([
			{ id: 'CMP-7-comment-1', author: 'maya', body: 'Agreed.', created: now.toISOString() }
		]);
	});

	it('removes several issues at once', () => {
		const store = new IssueStore();
		const count = store.issues.length;
		store.remove(['CMP-1', 'DOC-2']);
		expect(store.issues).toHaveLength(count - 2);
		expect(store.get('DOC-2')).toBeUndefined();
	});
});
