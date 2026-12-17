import { createContext } from 'svelte';
import { currentUser, labels, now, people, projects, seedIssues } from './fixtures.ts';
import {
	nextId,
	priorityLabel,
	statusLabel,
	type Issue,
	type IssueDraft,
	type Priority,
	type Status
} from './issues.ts';

/** What can change on an issue after it's created. */
export type IssueChange = Partial<
	Pick<Issue, 'status' | 'priority' | 'assignee' | 'labels' | 'due' | 'description'>
>;

/**
 * The demo's issues, held in memory: a reload starts over from the fixtures. Each app creates its
 * own, so tests never share one.
 */
export class IssueStore {
	issues: Issue[] = $state(seedIssues());
	readonly people = people;
	readonly projects = projects;
	readonly labels = labels;
	readonly currentUser = currentUser;
	readonly now = now;
	/** Everyone, as the options of a field that picks a person. */
	readonly personOptions = people.map((person) => ({ value: person.id, label: person.name }));
	/** Every label, as the options of a field that picks labels. */
	readonly labelOptions = labels.map((label) => ({ value: label.id, label: label.name }));
	#activity = 0;

	get(id: string | undefined): Issue | undefined {
		return this.issues.find((issue) => issue.id === id);
	}

	personName(id: string | undefined): string | undefined {
		return this.people.find((person) => person.id === id)?.name;
	}

	projectName(id: string | undefined): string | undefined {
		return this.projects.find((project) => project.id === id)?.name;
	}

	/** Adds an issue from `draft`, and returns it. */
	create(draft: IssueDraft): Issue {
		const project = this.projects.find((p) => p.id === draft.project)!;
		const at = this.now.toISOString();
		const issue: Issue = {
			...draft,
			id: nextId(this.issues, project),
			title: draft.title.trim(),
			labels: [],
			created: at,
			updated: at,
			comments: [],
			activity: []
		};
		issue.activity.push(this.#entry(issue.id, 'opened the issue'));
		this.issues.push(issue);
		return this.get(issue.id)!;
	}

	/** Applies `change` to the issue `id`, recording each field that changed in its activity. */
	update(id: string, change: IssueChange) {
		const issue = this.get(id);
		if (!issue) return;
		const notes = Object.entries(change)
			.filter(([field, value]) => issue[field as keyof IssueChange] !== value)
			.map(([field, value]) => this.#describe(field as keyof IssueChange, value));
		if (notes.length === 0) return;
		Object.assign(issue, change);
		issue.updated = this.now.toISOString();
		for (const note of notes) issue.activity.push(this.#entry(id, note));
	}

	comment(id: string, body: string) {
		const issue = this.get(id);
		if (!issue || !body.trim()) return;
		issue.comments.push({
			id: `${id}-comment-${issue.comments.length + 1}`,
			author: this.currentUser,
			body: body.trim(),
			created: this.now.toISOString()
		});
		issue.updated = this.now.toISOString();
	}

	remove(ids: readonly string[]) {
		this.issues = this.issues.filter((issue) => !ids.includes(issue.id));
	}

	#entry(issue: string, text: string) {
		return {
			id: `${issue}-activity-new-${++this.#activity}`,
			actor: this.currentUser,
			text,
			at: this.now.toISOString()
		};
	}

	#describe(field: keyof IssueChange, value: unknown): string {
		switch (field) {
			case 'status':
				return `set the status to ${statusLabel(value as Status)}`;
			case 'priority':
				return `set the priority to ${priorityLabel(value as Priority)}`;
			case 'assignee':
				return value ? `assigned ${this.personName(value as string)}` : 'removed the assignee';
			case 'labels':
				return 'changed the labels';
			case 'due':
				return value ? `set the due date to ${value as string}` : 'removed the due date';
			case 'description':
				return 'edited the description';
		}
	}
}

export const [getIssueStore, setIssueStore] = createContext<IssueStore>();
