import { describe, expect, it } from 'vitest';
import { people, projects, seedIssues } from '../../../demos/issue-tracker/fixtures.ts';
import {
	commentParts,
	defaultSort,
	draftErrors,
	filterIssues,
	formatView,
	isApple,
	nextId,
	pageCount,
	pageOf,
	parseView,
	priorities,
	priorityVariant,
	sidebarView,
	sortIssues,
	statuses,
	statusVariant,
	timeAgo,
	type Issue,
	type View
} from '../../../demos/issue-tracker/issues.ts';

const view = (change: Partial<View> = {}): View => ({ ...parseView(''), ...change });

const issue = (change: Partial<Issue>): Issue => ({
	id: 'CMP-1',
	project: 'components',
	title: 'An issue',
	description: '',
	status: 'todo',
	priority: 'none',
	labels: [],
	created: '2026-03-01T00:00:00.000Z',
	updated: '2026-03-01T00:00:00.000Z',
	comments: [],
	activity: [],
	...change
});

describe('parseView and formatView', () => {
	it('read an empty query as the plain list', () => {
		expect(parseView('')).toEqual({
			project: undefined,
			status: undefined,
			priority: undefined,
			assignee: undefined,
			query: '',
			sort: defaultSort,
			page: 1,
			issue: undefined
		});
		expect(formatView(parseView(''))).toBe('');
	});

	it('round-trip every field', () => {
		const full = view({
			project: 'docs',
			status: 'in-progress',
			priority: 'high',
			assignee: 'none',
			query: 'focus ring',
			sort: { column: 'priority', direction: 'ascending' },
			page: 3,
			issue: 'DOC-4'
		});
		expect(parseView(formatView(full))).toEqual(full);
		expect(formatView(full)).toBe(
			'?project=docs&status=in-progress&priority=high&assignee=none&q=focus+ring&sort=priority-asc&page=3&issue=DOC-4'
		);
	});

	it('leave the default sort out of the query', () => {
		expect(formatView(view({ sort: { column: 'updated', direction: 'descending' } }))).toBe('');
		expect(formatView(view({ sort: { column: 'updated', direction: 'ascending' } }))).toBe(
			'?sort=updated-asc'
		);
	});

	it('fall back to the defaults for values they do not recognize', () => {
		expect(parseView('?status=open&priority=huge&sort=colour-up&page=-2')).toEqual(view());
		expect(parseView('?page=1.5').page).toBe(1);
		expect(parseView('?sort=title').sort).toEqual(defaultSort);
	});
});

describe('sidebarView', () => {
	const viewOf = (search: string) => sidebarView(parseView(search), 'maya');

	it('is all issues for a view filtered by no project or person, whatever its other filters', () => {
		expect(viewOf('')).toEqual({ project: undefined, assignee: undefined });
		expect(viewOf('?status=todo&q=crash&page=2')).toEqual({
			project: undefined,
			assignee: undefined
		});
	});

	it('is a project’s for a view filtered by that project alone', () => {
		expect(viewOf('?project=tooling&page=2')).toEqual({ project: 'tooling', assignee: undefined });
	});

	it('is mine for a view filtered by the current user alone', () => {
		expect(viewOf('?assignee=maya')).toEqual({ project: undefined, assignee: 'maya' });
	});

	it('is none for a view filtered by a project and a person, or by someone else', () => {
		expect(viewOf('?project=tooling&assignee=maya')).toBeUndefined();
		expect(viewOf('?assignee=ana')).toBeUndefined();
		expect(viewOf('?assignee=none')).toBeUndefined();
	});
});

describe('filterIssues', () => {
	const issues = [
		issue({ id: 'CMP-1', title: 'Focus ring', status: 'todo', assignee: 'maya' }),
		issue({ id: 'CMP-2', title: 'Slider', status: 'done', priority: 'high' }),
		issue({ id: 'DOC-1', project: 'docs', title: 'Search', status: 'todo', assignee: 'jun' })
	];
	const ids = (change: Partial<View>) => filterIssues(issues, view(change)).map((i) => i.id);

	it('keeps every issue with no filter', () => {
		expect(ids({})).toEqual(['CMP-1', 'CMP-2', 'DOC-1']);
	});

	it('keeps the issues of a project', () => {
		expect(ids({ project: 'docs' })).toEqual(['DOC-1']);
	});

	it('keeps the issues with a status, a priority or an assignee', () => {
		expect(ids({ status: 'todo' })).toEqual(['CMP-1', 'DOC-1']);
		expect(ids({ priority: 'high' })).toEqual(['CMP-2']);
		expect(ids({ assignee: 'jun' })).toEqual(['DOC-1']);
	});

	it('keeps unassigned issues for the assignee none', () => {
		expect(ids({ assignee: 'none' })).toEqual(['CMP-2']);
	});

	it('matches the query in the title or the id, ignoring case and spaces around it', () => {
		expect(ids({ query: '  FOCUS ' })).toEqual(['CMP-1']);
		expect(ids({ query: 'doc-' })).toEqual(['DOC-1']);
	});

	it('combines the filters', () => {
		expect(ids({ project: 'components', status: 'todo' })).toEqual(['CMP-1']);
	});
});

describe('sortIssues', () => {
	const issues = [
		issue({ id: 'CMP-10', title: 'b', status: 'done', priority: 'low', assignee: 'tomas' }),
		issue({ id: 'CMP-9', title: 'a', status: 'backlog', priority: 'urgent' }),
		issue({ id: 'CMP-2', title: 'c', status: 'in-progress', priority: 'none', assignee: 'amara' })
	];
	const ids = (column: View['sort']['column'], direction: 'ascending' | 'descending') =>
		sortIssues(issues, { column, direction }, people).map((i) => i.id);

	it('orders ids by number, not as text', () => {
		expect(ids('id', 'ascending')).toEqual(['CMP-2', 'CMP-9', 'CMP-10']);
	});

	it('orders status and priority by their workflow', () => {
		expect(ids('status', 'ascending')).toEqual(['CMP-9', 'CMP-2', 'CMP-10']);
		expect(ids('priority', 'ascending')).toEqual(['CMP-9', 'CMP-10', 'CMP-2']);
	});

	it('orders assignees by name, with unassigned issues last', () => {
		expect(ids('assignee', 'ascending')).toEqual(['CMP-2', 'CMP-10', 'CMP-9']);
	});

	it('reverses the order for a descending sort', () => {
		expect(ids('title', 'descending')).toEqual(['CMP-2', 'CMP-10', 'CMP-9']);
	});
});

describe('pageOf and pageCount', () => {
	const items = Array.from({ length: 23 }, (_, index) => index);

	it('counts at least one page', () => {
		expect(pageCount(0)).toBe(1);
		expect(pageCount(23)).toBe(3);
	});

	it('gives a page of ten', () => {
		expect(pageOf(items, 2)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
		expect(pageOf(items, 3)).toEqual([20, 21, 22]);
	});

	it('keeps a page past the last on the last', () => {
		expect(pageOf(items, 9)).toEqual([20, 21, 22]);
	});
});

describe('nextId', () => {
	it('takes one past the highest number in the project', () => {
		const issues = [
			issue({ id: 'CMP-3' }),
			issue({ id: 'CMP-12' }),
			issue({ id: 'TL-40', project: 'tooling' })
		];
		expect(nextId(issues, projects[0])).toBe('CMP-13');
	});

	it('starts a project with no issues at 1', () => {
		expect(nextId([], projects[2])).toBe('TL-1');
	});
});

describe('draftErrors', () => {
	const draft = {
		project: 'docs',
		title: '',
		description: '',
		status: 'todo',
		priority: 'none'
	} as const;

	it('asks for a title', () => {
		expect(draftErrors({ ...draft, title: '   ' })).toEqual({ title: 'Give the issue a title.' });
	});

	it('is empty for a draft with a title', () => {
		expect(draftErrors({ ...draft, title: 'Fix it' })).toEqual({});
	});
});

describe('timeAgo', () => {
	const now = new Date('2026-03-14T12:00:00Z');

	it('names the largest unit that has passed', () => {
		expect(timeAgo('2026-03-11T12:00:00Z', now)).toBe('3 days ago');
		expect(timeAgo('2026-03-13T12:00:00Z', now)).toBe('yesterday');
		expect(timeAgo('2026-03-14T09:00:00Z', now)).toBe('3 hours ago');
		expect(timeAgo('2026-02-28T12:00:00Z', now)).toBe('2 weeks ago');
	});

	it('says just now for under a minute', () => {
		expect(timeAgo('2026-03-14T11:59:30Z', now)).toBe('just now');
	});
});

describe('seedIssues', () => {
	it('gives unique ids, each in its project', () => {
		const issues = seedIssues();
		expect(new Set(issues.map((i) => i.id)).size).toBe(issues.length);
		for (const { id, project } of issues) {
			expect(id.startsWith(`${projects.find((p) => p.id === project)!.key}-`)).toBe(true);
		}
	});

	it('gives fresh objects on each call', () => {
		expect(seedIssues()[0]).not.toBe(seedIssues()[0]);
	});

	it('fills more than one page', () => {
		expect(seedIssues().length).toBeGreaterThan(20);
	});
});

describe('statusVariant and priorityVariant', () => {
	it('shows an issue in progress in the accent and a done one as a success, others neutral', () => {
		expect(statuses.map(({ value }) => [value, statusVariant(value)])).toEqual([
			['backlog', 'neutral'],
			['todo', 'neutral'],
			['in-progress', 'accent'],
			['done', 'success'],
			['canceled', 'neutral']
		]);
	});

	it('shows an urgent priority as danger and a high one as a warning, others neutral', () => {
		expect(priorities.map(({ value }) => [value, priorityVariant(value)])).toEqual([
			['urgent', 'danger'],
			['high', 'warning'],
			['medium', 'neutral'],
			['low', 'neutral'],
			['none', 'neutral']
		]);
	});
});

describe('isApple', () => {
	it.each([
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
		'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
		'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
		'Mozilla/5.0 (iPod touch; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'
	])('finds an Apple platform in %s', (userAgent) => {
		expect(isApple(userAgent)).toBe(true);
	});

	it.each([
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
		'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
		'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'
	])('finds no Apple platform in %s', (userAgent) => {
		expect(isApple(userAgent)).toBe(false);
	});
});

describe('commentParts', () => {
	it('keeps a comment with no fence as one text part', () => {
		expect(commentParts('On it.\nSoon.')).toEqual([{ kind: 'text', text: 'On it.\nSoon.' }]);
	});

	it('splits out fenced code, dropping the fences, their language and blank lines around parts', () => {
		expect(
			commentParts('Try this:\n\n```ts\n\n\tconst a = 1;\n  b();\n\n```\n\nThen reload.')
		).toEqual([
			{ kind: 'text', text: 'Try this:' },
			{ kind: 'code', text: '\tconst a = 1;\n  b();' },
			{ kind: 'text', text: 'Then reload.' }
		]);
	});

	it('runs a fence left open to the end', () => {
		expect(commentParts('See:\n```\na();\nb();')).toEqual([
			{ kind: 'text', text: 'See:' },
			{ kind: 'code', text: 'a();\nb();' }
		]);
	});

	it('drops empty parts, such as an empty fence or a fence that starts the comment', () => {
		expect(commentParts('```\na();\n```\n```\n\n```')).toEqual([{ kind: 'code', text: 'a();' }]);
	});

	it('leaves backticks inside a line as text', () => {
		expect(commentParts('Call ```a()``` here')).toEqual([
			{ kind: 'text', text: 'Call ```a()``` here' }
		]);
	});
});
