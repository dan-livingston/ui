import { compareValues, type BadgeVariant, type TableSortDirection } from '@dan-livingston/ui';

export const statuses = [
	{ value: 'backlog', label: 'Backlog' },
	{ value: 'todo', label: 'To do' },
	{ value: 'in-progress', label: 'In progress' },
	{ value: 'done', label: 'Done' },
	{ value: 'canceled', label: 'Canceled' }
] as const;

export const priorities = [
	{ value: 'urgent', label: 'Urgent' },
	{ value: 'high', label: 'High' },
	{ value: 'medium', label: 'Medium' },
	{ value: 'low', label: 'Low' },
	{ value: 'none', label: 'No priority' }
] as const;

export type Status = (typeof statuses)[number]['value'];
export type Priority = (typeof priorities)[number]['value'];

export interface Person {
	id: string;
	name: string;
}

export interface Project {
	id: string;
	name: string;
	/** Goes in front of each issue's number, as in `CMP-12`. */
	key: string;
}

export interface Label {
	id: string;
	name: string;
}

export interface Comment {
	id: string;
	author: string;
	body: string;
	/** An ISO 8601 timestamp. */
	created: string;
}

export interface Activity {
	id: string;
	actor: string;
	text: string;
	/** An ISO 8601 timestamp. */
	at: string;
}

export interface Issue {
	/** The project's key and the issue's number, such as `CMP-12`. */
	id: string;
	project: string;
	title: string;
	description: string;
	status: Status;
	priority: Priority;
	/** A person's id, or undefined while nobody is assigned. */
	assignee?: string;
	labels: string[];
	/** A calendar date, `YYYY-MM-DD`. */
	due?: string;
	/** An ISO 8601 timestamp. */
	created: string;
	/** An ISO 8601 timestamp. */
	updated: string;
	comments: Comment[];
	activity: Activity[];
}

/** The fields a person fills in to create an issue. */
export interface IssueDraft {
	project: string;
	title: string;
	description: string;
	status: Status;
	priority: Priority;
	assignee?: string;
}

export const statusLabel = (status: Status) => statuses.find((s) => s.value === status)!.label;
export const priorityLabel = (priority: Priority) =>
	priorities.find((p) => p.value === priority)!.label;

/** The tone of a status's badge: work under way stands out, and finished work reads as done. */
export const statusVariant = (status: Status): BadgeVariant =>
	status === 'in-progress' ? 'accent' : status === 'done' ? 'success' : 'neutral';
/** The tone of a priority's badge: only priorities that need attention soon stand out. */
export const priorityVariant = (priority: Priority): BadgeVariant =>
	priority === 'urgent' ? 'danger' : priority === 'high' ? 'warning' : 'neutral';

export const isStatus = (value: unknown): value is Status =>
	statuses.some((status) => status.value === value);
export const isPriority = (value: unknown): value is Priority =>
	priorities.some((priority) => priority.value === value);

/** An issue's number within its project: `CMP-12` → 12. */
export const issueNumber = (id: string) => Number(id.slice(id.lastIndexOf('-') + 1));

export const sortColumns = ['id', 'title', 'status', 'priority', 'assignee', 'updated'] as const;
export type SortColumn = (typeof sortColumns)[number];

export interface Sort {
	column: SortColumn;
	direction: TableSortDirection;
}

/** Everything the list shows that a link can point to: it all lives in the URL's query. */
export interface View {
	/** A project's id, or undefined for every project. */
	project?: string;
	status?: Status;
	priority?: Priority;
	/** A person's id, or `none` for unassigned issues. */
	assignee?: string;
	/** Text the title or id must contain. */
	query: string;
	sort: Sort;
	page: number;
	/** The id of the issue open beside the list. */
	issue?: string;
}

/** The project and assignee a sidebar link filters by: a project's, all issues', or mine. */
export type SidebarView = Pick<View, 'project' | 'assignee'>;

/**
 * The sidebar link `view` shows: a project's or all issues' when it filters by no one, mine when it
 * filters by `currentUser` alone. The sidebar links to a project or to my issues, never both, and
 * never to another person's, so any other view has no link of its own.
 */
export function sidebarView(view: View, currentUser: string): SidebarView | undefined {
	if (!view.assignee) return { project: view.project, assignee: undefined };
	if (view.project || view.assignee !== currentUser) return undefined;
	return { project: undefined, assignee: view.assignee };
}

export const defaultSort: Sort = { column: 'updated', direction: 'descending' };

export const pageSize = 10;

/** The view a URL's query describes. Anything it doesn't recognize falls back to the default. */
export function parseView(search: string): View {
	const params = new URLSearchParams(search);
	const status = params.get('status');
	const priority = params.get('priority');
	const [column, direction] = (params.get('sort') ?? '').split('-');
	const page = Number(params.get('page'));
	const sort =
		sortColumns.includes(column as SortColumn) && (direction === 'asc' || direction === 'desc')
			? {
					column: column as SortColumn,
					direction: direction === 'asc' ? ('ascending' as const) : ('descending' as const)
				}
			: defaultSort;
	return {
		project: params.get('project') || undefined,
		status: isStatus(status) ? status : undefined,
		priority: isPriority(priority) ? priority : undefined,
		assignee: params.get('assignee') || undefined,
		query: params.get('q') ?? '',
		sort,
		page: Number.isInteger(page) && page > 0 ? page : 1,
		issue: params.get('issue') || undefined
	};
}

/** The query for `view`, leaving out what's at its default, so a plain list has none. */
export function formatView(view: View): string {
	const params = new URLSearchParams();
	if (view.project) params.set('project', view.project);
	if (view.status) params.set('status', view.status);
	if (view.priority) params.set('priority', view.priority);
	if (view.assignee) params.set('assignee', view.assignee);
	if (view.query) params.set('q', view.query);
	if (view.sort.column !== defaultSort.column || view.sort.direction !== defaultSort.direction) {
		params.set(
			'sort',
			`${view.sort.column}-${view.sort.direction === 'ascending' ? 'asc' : 'desc'}`
		);
	}
	if (view.page > 1) params.set('page', String(view.page));
	if (view.issue) params.set('issue', view.issue);
	const query = params.toString();
	return query ? `?${query}` : '';
}

/** The issues `view`'s project and filters keep, in their original order. */
export function filterIssues(issues: readonly Issue[], view: View): Issue[] {
	const query = view.query.trim().toLocaleLowerCase('en');
	return issues.filter(
		(issue) =>
			(!view.project || issue.project === view.project) &&
			(!view.status || issue.status === view.status) &&
			(!view.priority || issue.priority === view.priority) &&
			(!view.assignee ||
				(view.assignee === 'none' ? !issue.assignee : issue.assignee === view.assignee)) &&
			(!query ||
				issue.title.toLocaleLowerCase('en').includes(query) ||
				issue.id.toLocaleLowerCase('en').includes(query))
	);
}

const rank = <T>(values: readonly { value: T }[], value: T) =>
	values.findIndex((entry) => entry.value === value);

/**
 * Orders two issues ascending by `column`. Status and priority follow their workflow rather than
 * the alphabet, and ids compare by number, so `CMP-9` comes before `CMP-10`.
 */
export function compareIssues(
	column: SortColumn,
	people: readonly Person[]
): (a: Issue, b: Issue) => number {
	switch (column) {
		case 'id':
			return (a, b) => compareValues(a.project, b.project) || issueNumber(a.id) - issueNumber(b.id);
		case 'status':
			return (a, b) => rank(statuses, a.status) - rank(statuses, b.status);
		case 'priority':
			return (a, b) => rank(priorities, a.priority) - rank(priorities, b.priority);
		case 'assignee': {
			// Unassigned issues sort last, as nobody's name comes after everyone's.
			const name = (issue: Issue) => people.find((person) => person.id === issue.assignee)?.name;
			return (a, b) => {
				const [nameA, nameB] = [name(a), name(b)];
				if (nameA === undefined || nameB === undefined) {
					return Number(nameA === undefined) - Number(nameB === undefined);
				}
				return compareValues(nameA, nameB);
			};
		}
		default:
			return (a, b) => compareValues(a[column], b[column]);
	}
}

/**
 * Every issue in `sort`'s order, stable for equal ones. The list sorts before it pages, so a page
 * shows the next issues in that order rather than one page's issues reordered.
 */
export function sortIssues(
	issues: readonly Issue[],
	sort: Sort,
	people: readonly Person[]
): Issue[] {
	const compare = compareIssues(sort.column, people);
	const sign = sort.direction === 'descending' ? -1 : 1;
	return issues.toSorted((a, b) => sign * compare(a, b));
}

export const pageCount = (count: number) => Math.max(1, Math.ceil(count / pageSize));

/** The issues on `page`, kept within the pages there are. */
export function pageOf<T>(items: readonly T[], page: number): T[] {
	const last = pageCount(items.length);
	const start = (Math.min(Math.max(page, 1), last) - 1) * pageSize;
	return items.slice(start, start + pageSize);
}

/** The id a new issue in `project` takes: one past the highest number the project has used. */
export function nextId(issues: readonly Issue[], project: Project): string {
	const numbers = issues
		.filter((issue) => issue.project === project.id)
		.map((issue) => issueNumber(issue.id));
	return `${project.key}-${Math.max(0, ...numbers) + 1}`;
}

/** What's wrong with a draft, by field, empty when it can be created. */
export function draftErrors(draft: IssueDraft): Partial<Record<keyof IssueDraft, string>> {
	return draft.title.trim() ? {} : { title: 'Give the issue a title.' };
}

/** A run of a comment's text, or code fenced in it. */
export interface CommentPart {
	kind: 'text' | 'code';
	text: string;
}

const fence = /^```/;

/**
 * `body` split into its text and the code fenced in it, as Markdown fences it: between lines that
 * start with three backticks, the first of which may name the language. A fence left open runs to
 * the end. Blank lines around each part are dropped, and so is a text part with nothing else.
 */
export function commentParts(body: string): CommentPart[] {
	const parts: CommentPart[] = [];
	let kind: CommentPart['kind'] = 'text';
	let lines: string[] = [];
	const flush = () => {
		const text = kind === 'code' ? trimBlankLines(lines) : lines.join('\n').trim();
		if (text) parts.push({ kind, text });
		lines = [];
	};
	for (const line of body.split('\n')) {
		if (fence.test(line)) {
			flush();
			kind = kind === 'text' ? 'code' : 'text';
		} else {
			lines.push(line);
		}
	}
	flush();
	return parts;
}

/** `lines` joined, without blank lines at either end, keeping the indentation of the first. */
function trimBlankLines(lines: string[]): string {
	const first = lines.findIndex((line) => line.trim());
	const last = lines.findLastIndex((line) => line.trim());
	return first === -1 ? '' : lines.slice(first, last + 1).join('\n');
}

const units = [
	['year', 365 * 24 * 60 * 60_000],
	['month', 30 * 24 * 60 * 60_000],
	['week', 7 * 24 * 60 * 60_000],
	['day', 24 * 60 * 60_000],
	['hour', 60 * 60_000],
	['minute', 60_000]
] as const;

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** How long before `now` the timestamp `at` was, such as "3 days ago" or "just now". */
export function timeAgo(at: string, now: Date): string {
	const elapsed = now.getTime() - new Date(at).getTime();
	for (const [unit, ms] of units) {
		if (Math.abs(elapsed) >= ms) return relative.format(-Math.round(elapsed / ms), unit);
	}
	return 'just now';
}

/**
 * Whether the browser whose user agent string is `userAgent` runs on an Apple platform, whose
 * shortcuts use ⌘ where others use Ctrl. iPadOS reports a Mac, which also uses ⌘.
 */
export const isApple = (userAgent: string) => /Macintosh|iPhone|iPad|iPod/.test(userAgent);
