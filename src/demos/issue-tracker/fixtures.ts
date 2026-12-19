import type { Issue, Label, Person, Project } from './issues.ts';

/**
 * The demo's clock. Every timestamp below is set against it, and new issues and comments take it,
 * so "3 days ago" reads the same on every visit and in every test.
 */
export const now = new Date('2026-03-14T12:00:00Z');

/** The person using the demo. */
export const currentUser = 'maya';

export const people: Person[] = [
	{ id: 'maya', name: 'Maya Okafor' },
	{ id: 'tomas', name: 'Tomás Lindqvist' },
	{ id: 'priya', name: 'Priya Raman' },
	{ id: 'jun', name: 'Jun Watanabe' },
	{ id: 'amara', name: 'Amara Diallo' },
	{ id: 'eli', name: 'Eli Brennan' }
];

export const projects: Project[] = [
	{ id: 'components', name: 'Components', key: 'CMP' },
	{ id: 'docs', name: 'Docs site', key: 'DOC' },
	{ id: 'tooling', name: 'Tooling', key: 'TL' }
];

export const labels: Label[] = [
	{ id: 'bug', name: 'Bug' },
	{ id: 'feature', name: 'Feature' },
	{ id: 'a11y', name: 'Accessibility' },
	{ id: 'rtl', name: 'Right to left' },
	{ id: 'perf', name: 'Performance' },
	{ id: 'design', name: 'Design' },
	{ id: 'docs', name: 'Docs' },
	{ id: 'ci', name: 'CI' }
];

/** A timestamp `days` and `hours` before `now`. */
function ago(days: number, hours = 0): string {
	return new Date(now.getTime() - (days * 24 + hours) * 60 * 60_000).toISOString();
}

type Seed = Pick<Issue, 'id' | 'title' | 'status' | 'priority'> &
	Partial<Pick<Issue, 'assignee' | 'labels' | 'due' | 'description'>> & {
		/** Days before `now` the issue was opened, and last changed. */
		opened: number;
		changed: number;
		by: string;
		comments?: [author: string, body: string, daysAgo: number][];
	};

const seeds: Seed[] = [
	{
		id: 'CMP-1',
		title: 'Combobox loses its highlight when the list re-renders',
		status: 'done',
		priority: 'high',
		assignee: 'tomas',
		labels: ['bug'],
		opened: 60,
		changed: 41,
		by: 'priya',
		comments: [
			['tomas', 'Keyed the options by value, so the highlighted one survives a filter.', 42],
			['priya', 'Confirmed fixed in Firefox and Safari.', 41]
		]
	},
	{
		id: 'CMP-2',
		title: 'Select should support a placeholder',
		status: 'done',
		priority: 'medium',
		assignee: 'maya',
		labels: ['feature'],
		opened: 58,
		changed: 50,
		by: 'amara'
	},
	{
		id: 'CMP-3',
		title: 'Tooltip flickers when the pointer crosses its gap',
		status: 'done',
		priority: 'medium',
		assignee: 'jun',
		labels: ['bug'],
		opened: 55,
		changed: 33,
		by: 'eli'
	},
	{
		id: 'CMP-4',
		title: 'Table rows need a selection model',
		status: 'todo',
		priority: 'high',
		labels: ['feature'],
		opened: 40,
		changed: 6,
		by: 'maya',
		description:
			'Apps put a checkbox in a cell today, which leaves the header without a "select all" control.',
		comments: [
			['priya', 'A header snippet would cover select-all without a full selection model.', 6]
		]
	},
	{
		id: 'CMP-5',
		title: 'DatePicker announces the wrong month in Safari',
		status: 'in-progress',
		priority: 'urgent',
		assignee: 'priya',
		labels: ['bug', 'a11y'],
		due: '2026-03-18',
		opened: 12,
		changed: 1,
		by: 'tomas',
		comments: [
			['priya', 'VoiceOver reads the previous month after Page Down. Reproduced on macOS 15.', 10],
			['tomas', 'The live region updates before the grid re-renders, I think.', 4],
			[
				'priya',
				'Yes: delaying the announcement a frame fixes it.\n```ts\nrequestAnimationFrame(() => {\n\tannouncement = monthLabel;\n});\n```\nPR soon.',
				1
			]
		]
	},
	{
		id: 'CMP-6',
		title: 'Slider thumb overlaps its label in right to left',
		status: 'todo',
		priority: 'medium',
		assignee: 'amara',
		labels: ['bug', 'rtl'],
		opened: 21,
		changed: 9,
		by: 'amara'
	},
	{
		id: 'CMP-7',
		title: 'Add a Rating component',
		status: 'backlog',
		priority: 'low',
		labels: ['feature'],
		opened: 35,
		changed: 35,
		by: 'eli'
	},
	{
		id: 'CMP-8',
		title: 'Menus should close when the window loses focus',
		status: 'in-progress',
		priority: 'medium',
		assignee: 'jun',
		labels: ['bug'],
		opened: 18,
		changed: 2,
		by: 'jun'
	},
	{
		id: 'CMP-9',
		title: 'Toast region covers the bottom of a Drawer',
		status: 'todo',
		priority: 'high',
		assignee: 'tomas',
		labels: ['bug', 'design'],
		due: '2026-03-27',
		opened: 9,
		changed: 3,
		by: 'maya'
	},
	{
		id: 'CMP-10',
		title: 'Tabs overflow on narrow screens',
		status: 'backlog',
		priority: 'medium',
		labels: ['design'],
		opened: 30,
		changed: 14,
		by: 'priya'
	},
	{
		id: 'CMP-11',
		title: 'Combobox needs a multiple selection mode',
		status: 'backlog',
		priority: 'medium',
		labels: ['feature'],
		opened: 16,
		changed: 16,
		by: 'tomas',
		description: 'Picking several labels for an issue takes a menu of checkboxes today.'
	},
	{
		id: 'CMP-12',
		title: 'NumberField rounds pasted values too early',
		status: 'canceled',
		priority: 'low',
		assignee: 'eli',
		labels: ['bug'],
		opened: 44,
		changed: 39,
		by: 'eli',
		comments: [['eli', 'Works as specified: the step rounds on commit, not on paste.', 39]]
	},
	{
		id: 'CMP-13',
		title: 'Avatar initials miss letters with diacritics',
		status: 'done',
		priority: 'low',
		assignee: 'amara',
		labels: ['bug'],
		opened: 27,
		changed: 20,
		by: 'tomas'
	},
	{
		id: 'CMP-14',
		title: 'Feed should keep focus on the article that loaded more',
		status: 'todo',
		priority: 'medium',
		assignee: 'priya',
		labels: ['a11y'],
		opened: 8,
		changed: 8,
		by: 'priya'
	},
	{
		id: 'CMP-15',
		title: 'WindowSplitter remembers no size between visits',
		status: 'backlog',
		priority: 'none',
		labels: ['feature'],
		opened: 5,
		changed: 5,
		by: 'jun'
	},
	{
		id: 'DOC-1',
		title: 'Landing page cards take too long to render',
		status: 'in-progress',
		priority: 'high',
		assignee: 'maya',
		labels: ['perf'],
		due: '2026-03-20',
		opened: 15,
		changed: 0.2,
		by: 'eli',
		comments: [
			['maya', 'Every hero example mounts at once. Rendering below the fold lazily halves it.', 3]
		]
	},
	{
		id: 'DOC-2',
		title: 'Show keyboard tables on every component page',
		status: 'done',
		priority: 'medium',
		assignee: 'priya',
		labels: ['docs', 'a11y'],
		opened: 50,
		changed: 31,
		by: 'priya'
	},
	{
		id: 'DOC-3',
		title: 'Copy button announces nothing to screen readers',
		status: 'done',
		priority: 'high',
		assignee: 'jun',
		labels: ['bug', 'a11y'],
		opened: 38,
		changed: 29,
		by: 'amara'
	},
	{
		id: 'DOC-4',
		title: 'Add app demos built from the components',
		status: 'in-progress',
		priority: 'medium',
		assignee: 'maya',
		labels: ['docs', 'feature'],
		opened: 7,
		changed: 0.1,
		by: 'maya',
		description: 'Whole apps show how the components work together, and find the gaps between them.'
	},
	{
		id: 'DOC-5',
		title: 'Search the docs',
		status: 'backlog',
		priority: 'low',
		labels: ['feature'],
		opened: 25,
		changed: 25,
		by: 'eli'
	},
	{
		id: 'DOC-6',
		title: 'Dark mode code blocks are low contrast',
		status: 'todo',
		priority: 'medium',
		assignee: 'amara',
		labels: ['design', 'a11y'],
		opened: 11,
		changed: 4,
		by: 'jun'
	},
	{
		id: 'DOC-7',
		title: 'Theming guide needs a full example theme',
		status: 'backlog',
		priority: 'none',
		labels: ['docs'],
		opened: 19,
		changed: 19,
		by: 'tomas'
	},
	{
		id: 'DOC-8',
		title: 'Broken link to the Tokens page in Getting started',
		status: 'canceled',
		priority: 'low',
		labels: ['bug', 'docs'],
		opened: 13,
		changed: 12,
		by: 'eli',
		comments: [['maya', 'The link check already fails the build on this. Not a real break.', 12]]
	},
	{
		id: 'TL-1',
		title: 'Run WebKit tests in Docker on every Linux',
		status: 'done',
		priority: 'high',
		assignee: 'eli',
		labels: ['ci'],
		opened: 70,
		changed: 45,
		by: 'eli'
	},
	{
		id: 'TL-2',
		title: 'CI takes eleven minutes',
		status: 'in-progress',
		priority: 'high',
		assignee: 'eli',
		labels: ['ci', 'perf'],
		due: '2026-03-31',
		opened: 22,
		changed: 1,
		by: 'tomas',
		comments: [
			['eli', 'Sharding the browser tests by engine gets it to six.', 5],
			['tomas', 'Can we cache the Playwright image?', 1]
		]
	},
	{
		id: 'TL-3',
		title: 'Lint for physical properties in stories',
		status: 'done',
		priority: 'medium',
		assignee: 'jun',
		labels: ['rtl'],
		opened: 48,
		changed: 36,
		by: 'jun'
	},
	{
		id: 'TL-4',
		title: 'Flaky Firefox connection refused errors',
		status: 'done',
		priority: 'urgent',
		assignee: 'tomas',
		labels: ['ci', 'bug'],
		opened: 34,
		changed: 30,
		by: 'priya'
	},
	{
		id: 'TL-5',
		title: 'Check token contrast in forced colors',
		status: 'todo',
		priority: 'medium',
		labels: ['a11y'],
		opened: 6,
		changed: 6,
		by: 'amara'
	},
	{
		id: 'TL-6',
		title: 'Publish a changelog with each release',
		status: 'backlog',
		priority: 'low',
		assignee: 'maya',
		labels: ['docs'],
		opened: 28,
		changed: 17,
		by: 'maya'
	}
];

const projectOf = (id: string) => projects.find((project) => id.startsWith(`${project.key}-`))!;

/** The issues the demo starts with. Each call gives fresh objects, so changes never leak between stores. */
export function seedIssues(): Issue[] {
	return seeds.map(({ opened, changed, by, comments = [], ...seed }) => ({
		description: '',
		labels: [],
		...seed,
		project: projectOf(seed.id).id,
		created: ago(opened),
		updated: ago(Math.floor(changed), (changed % 1) * 24),
		comments: comments.map(([author, body, daysAgo], index) => ({
			id: `${seed.id}-comment-${index + 1}`,
			author,
			body,
			created: ago(daysAgo)
		})),
		activity: [
			{ id: `${seed.id}-activity-1`, actor: by, text: 'opened the issue', at: ago(opened) }
		]
	}));
}
