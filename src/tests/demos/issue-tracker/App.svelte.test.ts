import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { expectNoViolations } from '../../fixtures/axe.js';
import { date } from '../../fixtures/calendar-dates.js';
import { emulateColorScheme, resetColorScheme, shownScheme } from '../../fixtures/color-scheme.js';
import { bodyRowsOf, cellsOf, textsOf } from '../../fixtures/element-texts.js';
import { defaultsPrevented } from '../../fixtures/key-default.js';
import { pickOption } from '../../fixtures/pick-option.js';
import { contentWidth } from '../../fixtures/rect.js';
import { overrideToken } from '../../fixtures/tokens.js';
import { resizeViewport } from '../../fixtures/viewport.js';
import { expectVisuallyHidden } from '../../fixtures/visually-hidden.js';
import IssueTrackerFixture from '../../fixtures/IssueTrackerFixture.svelte';

const wide = { width: 1280, height: 900 };
const narrow = { width: 414, height: 896 };

async function setup(search = '', viewport = wide) {
	await resizeViewport(viewport.width, viewport.height);
	const onnavigate = vi.fn<(search: string, replace?: boolean) => void>();
	await render(IssueTrackerFixture, { search, onnavigate });
	const list = page.getByRole('table');
	await expect.element(list).toBeVisible();
	return { onnavigate, list };
}

/** The cells of a row's issue columns, after its selection checkbox. */
const issueCellsOf = (row: Locator) => cellsOf(row).slice(1);

/** The text of each body row's cell in issue column `index`, top to bottom. */
const column = (table: Locator, index: number) =>
	textsOf(bodyRowsOf(table).map((row) => issueCellsOf(row)[index]));

const titles = (table: Locator) => column(table, 1);

/** The cell in column `index` of the row whose title is `title`. */
const cellOf = (table: Locator, title: string, index: number) =>
	issueCellsOf(bodyRowsOf(table).find((row) => row.getByRole('link', { name: title }).query())!)[
		index
	];

const detail = () => page.getByRole('region', { name: /^CMP-|^DOC-|^TL-|Issue not found/ });

/** The toast showing `message`, whose `data-variant` gives its tone. */
const toast = (message: string) =>
	page
		.getByRole('region', { name: 'Notifications' })
		.getByRole('listitem')
		.filter({ hasText: message });

/**
 * Cancels every click once it's back at the window, after the app's own listener has seen it, so
 * a link the app leaves to the browser doesn't take the test page away.
 */
function stopClicks() {
	const stop = (event: MouseEvent) => event.preventDefault();
	window.addEventListener('click', stop);
	onTestFinished(() => window.removeEventListener('click', stop));
}

/**
 * Runs axe in a light and then a dark OS scheme: an overlay draws its own surfaces and borders,
 * where a contrast problem can show in one scheme only.
 */
async function expectNoViolationsInEitherScheme() {
	for (const scheme of ['light', 'dark'] as const) {
		await emulateColorScheme(scheme);
		expect(shownScheme()).toBe(scheme);
		await expectNoViolations();
	}
}

/** The boxes of the form fields inside `container`, each a field's label, control and messages. */
const fieldBoxes = (container: Locator) =>
	[...container.element().querySelectorAll('[data-ui-field]')].map((field) =>
		field.getBoundingClientRect()
	);

/** Expects every box in `boxes` inside `outer` and clear of the others. */
function expectApartWithin(boxes: DOMRect[], outer: DOMRect) {
	for (const [index, box] of boxes.entries()) {
		expect(box.left).toBeGreaterThanOrEqual(outer.left);
		expect(box.right).toBeLessThanOrEqual(outer.right);
		for (const other of boxes.slice(index + 1)) {
			const apart =
				box.right <= other.left ||
				other.right <= box.left ||
				box.bottom <= other.top ||
				other.bottom <= box.top;
			expect(apart).toBe(true);
		}
	}
}

/** Makes the browser report `userAgent` until the test ends, as another platform's would. */
function stubUserAgent(userAgent: string) {
	const spy = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
	onTestFinished(() => spy.mockRestore());
}

afterEach(resetColorScheme);

describe('issue tracker', () => {
	it('shows the first page of every issue, most recently updated first, with no violations', async () => {
		const { list } = await setup();
		expect(titles(list)).toHaveLength(10);
		expect(titles(list)[0]).toBe('Add app demos built from the components');
		await expect.element(page.getByRole('navigation', { name: 'Pages' })).toBeVisible();
		await expectNoViolationsInEitherScheme();
	});

	describe('an issue’s details', () => {
		it('open beside the list on a wide screen, and take focus', async () => {
			const { onnavigate } = await setup();
			await page.getByRole('link', { name: 'CI takes eleven minutes' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?issue=TL-2', false);

			const heading = page.getByRole('heading', { level: 2, name: 'TL-2 CI takes eleven minutes' });
			await expect.element(heading).toHaveFocus();
			await expect.element(page.getByRole('separator', { name: 'Issues' })).toBeVisible();
			// The table scrolls inside its region, which its pane bounds.
			const table = page
				.getByRole('table', { name: 'All issues' })
				.element()
				.parentElement!.getBoundingClientRect();
			const pane = detail().element().getBoundingClientRect();
			expect(pane.left).toBeGreaterThanOrEqual(table.right);
			expect(pane.top).toBeLessThan(table.bottom);
			expect(document.title).toBe('TL-2 CI takes eleven minutes · Pinecone');
			await expect
				.element(detail().getByRole('combobox', { name: 'Status' }))
				.toHaveTextContent('In progress');
			await expectNoViolationsInEitherScheme();
		});

		it.each([
			['beside the list on a wide screen', wide, detail],
			[
				'in the drawer on a narrow screen',
				narrow,
				() => page.getByRole('dialog', { name: 'TL-2 CI takes eleven minutes' })
			]
		])('lay the issue’s fields out %s, clear of each other', async (_, viewport, pane) => {
			// Wider than the pane, so every field has to shrink to fit it.
			overrideToken('--ui-field-min-inline-size', '100rem');
			await setup('?issue=TL-2', viewport);
			await expect.element(pane()).toBeVisible();

			expectApartWithin(fieldBoxes(pane()), pane().element().getBoundingClientRect());
		});

		it('return focus to the issue’s link when they close', async () => {
			const { onnavigate } = await setup('?issue=TL-2');
			await detail().getByRole('button', { name: 'Close' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('', false);
			await expect
				.element(page.getByRole('link', { name: 'CI takes eleven minutes' }))
				.toHaveFocus();
		});

		it('open in a drawer on a narrow screen, which closes them', async () => {
			const { onnavigate } = await setup('', narrow);
			await page.getByRole('link', { name: 'CI takes eleven minutes' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?issue=TL-2', false);
			const drawer = page.getByRole('dialog', { name: 'TL-2 CI takes eleven minutes' });
			await expect.element(drawer).toBeVisible();
			await expect.element(page.getByRole('separator', { name: 'Issues' })).not.toBeInTheDocument();
			await expectNoViolationsInEitherScheme();

			await drawer.getByRole('button', { name: 'Close' }).click();
			expect(onnavigate.mock.calls).toEqual([
				['?issue=TL-2', false],
				['', false]
			]);
			await expect.element(drawer).not.toBeInTheDocument();
		});

		it('say so when the issue in the URL doesn’t exist', async () => {
			await setup('?issue=CMP-999');
			await expect
				.element(page.getByRole('heading', { level: 2, name: 'Issue not found' }))
				.toBeVisible();
			await expect
				.element(page.getByText("There's no issue CMP-999.", { exact: false }))
				.toBeVisible();
		});

		it('change the issue in place, and log the change in its activity', async () => {
			const { list } = await setup('?issue=CMP-7');
			await pickOption(detail().getByRole('combobox', { name: 'Status' }), 'Done');
			await expect.poll(() => cellOf(list, 'Add a Rating component', 2).textContent).toBe('Done');

			await detail().getByRole('tab', { name: 'Activity' }).click();
			await expect.element(detail().getByText(/Maya Okafor set the status to Done/)).toBeVisible();
		});

		it('assign the issue with the combobox', async () => {
			const { list } = await setup('?issue=CMP-7');
			await userEvent.type(detail().getByRole('combobox', { name: 'Assignee' }), 'Jun');
			await page.getByRole('option', { name: 'Jun Watanabe' }).click();
			await expect
				.poll(() => cellOf(list, 'Add a Rating component', 4).textContent?.trim())
				.toMatch(/Jun Watanabe$/);
		});

		it('set the due date from the calendar, with no violations while it’s open', async () => {
			await setup('?issue=CMP-5');
			await detail()
				.getByRole('button', { name: /^Change the due date/ })
				.click();
			await expect.element(page.getByRole('dialog', { name: 'Due date' })).toBeVisible();
			await expectNoViolationsInEitherScheme();

			await date('2026-03-25').click();
			await detail().getByRole('tab', { name: 'Activity' }).click();
			await expect
				.element(detail().getByText(/Maya Okafor set the due date to 2026-03-25/))
				.toBeVisible();
		});

		it('label the issue from the labels combobox, and remove a label', async () => {
			await setup('?issue=CMP-7');
			const labels = detail().getByRole('combobox', { name: 'Labels' });
			await labels.fill('bu');
			await page.getByRole('option', { name: 'Bug' }).click();
			// The list stays open for more picks, over the labels below it.
			await userEvent.keyboard('{Escape}');
			await expect.element(detail().getByRole('button', { name: 'Remove Bug' })).toBeVisible();
			await expect.element(detail().getByRole('button', { name: 'Remove Feature' })).toBeVisible();

			await detail().getByRole('button', { name: 'Remove Feature' }).click();
			await expect
				.element(detail().getByRole('button', { name: 'Remove Feature' }))
				.not.toBeInTheDocument();
			await detail().getByRole('tab', { name: 'Activity' }).click();
			await expect
				.element(
					detail()
						.getByText(/changed the labels/)
						.first()
				)
				.toBeVisible();
		});

		// See the alert dialog's check below: in Firefox the page crashes after axe runs over the list.
		// It crashes over this Combobox's list as it does over the dialog, so the skip isn't the dialog's alone.
		it.skipIf(server.browser === 'firefox')(
			'have no violations with the labels list open',
			async () => {
				await setup('?issue=CMP-7');
				await detail().getByRole('combobox', { name: 'Labels' }).click();
				await expect.element(page.getByRole('listbox', { name: 'Labels' })).toBeVisible();
				await expectNoViolationsInEitherScheme();
			}
		);

		it('save the description, and drop an unsaved one when another issue opens', async () => {
			await setup('?issue=CMP-7');
			const description = detail().getByRole('textbox', { name: 'Description' });
			const save = detail().getByRole('button', { name: 'Save description' });
			await expect.element(save).toBeDisabled();
			await userEvent.type(description, 'Five stars, half steps.');
			await save.click();
			await expect.element(save).toBeDisabled();
			await detail().getByRole('tab', { name: 'Activity' }).click();
			await expect.element(detail().getByText(/Maya Okafor edited the description/)).toBeVisible();

			await userEvent.type(description, ' Unsaved.');
			await page.getByRole('link', { name: 'Table rows need a selection model' }).click();
			await expect
				.element(detail().getByRole('textbox', { name: 'Description' }))
				.toHaveValue(
					'Apps put a checkbox in a cell today, which leaves the header without a "select all" control.'
				);
		});

		it('take comments', async () => {
			await setup('?issue=CMP-7');
			await userEvent.type(detail().getByRole('textbox', { name: 'Add a comment' }), 'On it.');
			await detail().getByRole('button', { name: 'Comment' }).click();
			await expect.element(detail().getByRole('tab', { name: 'Comments (1)' })).toBeVisible();
			await expect.element(detail().getByRole('article')).toHaveAccessibleDescription('On it.');
			await expect
				.element(detail().getByRole('textbox', { name: 'Add a comment' }))
				.toHaveValue('');
		});

		it.each([
			['beside the list on a wide screen', wide, detail],
			[
				'in the drawer on a narrow screen',
				narrow,
				() => page.getByRole('dialog', { name: 'CMP-7 Add a Rating component' })
			]
		])(
			'show code fenced in a comment in a code block that copies it, %s',
			async (_, viewport, pane) => {
				const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
				// Long enough to wrap, so a block that widened the comment would pass the screen's edge.
				const code = `save(); // ${'x'.repeat(300)}`;
				await setup('?issue=CMP-7', viewport);
				await userEvent.fill(
					pane().getByRole('textbox', { name: 'Add a comment' }),
					`Try this:\n\`\`\`js\n${code}\n\`\`\`\nThen reload.`
				);
				await pane().getByRole('button', { name: 'Comment' }).click();
				const comment = pane().getByRole('article');

				await expect.element(comment.getByText('Try this:')).toBeVisible();
				await expect.element(comment.getByText('Then reload.')).toBeVisible();
				await expect.element(comment).toHaveAccessibleDescription(`Try this: ${code} Then reload.`);
				const pre = comment.element().querySelector('pre')!;
				expect(pre.textContent).toBe(code);
				expect(pre.getBoundingClientRect().right).toBeLessThanOrEqual(viewport.width);
				expect(pre.scrollWidth).toBeLessThanOrEqual(pre.clientWidth);
				await comment.getByRole('button', { name: 'Copy code' }).click();
				expect(writeText).toHaveBeenCalledExactlyOnceWith(code);
				await expect.element(comment.getByRole('status')).toHaveTextContent('Copied');
			}
		);

		it('keep the line breaks in a comment’s text', async () => {
			await setup('?issue=CMP-7');
			await userEvent.fill(
				detail().getByRole('textbox', { name: 'Add a comment' }),
				'First line.\nSecond line.'
			);
			await detail().getByRole('button', { name: 'Comment' }).click();
			const text = detail()
				.getByRole('article')
				.getByRole('paragraph')
				.filter({ hasText: 'First line.' });
			await expect.element(text).toBeVisible();
			const paragraph = text.element();
			const lineHeight = parseFloat(getComputedStyle(paragraph).lineHeight);

			// Two lines tall, though either line fits on one.
			expect(paragraph.getBoundingClientRect().height).toBeCloseTo(2 * lineHeight, 0);
		});

		it('keep a comment’s avatar round beside a comment of several lines', async () => {
			await setup('?issue=CMP-7');
			const body = 'A comment long enough to wrap onto several lines. '.repeat(6);
			await userEvent.fill(detail().getByRole('textbox', { name: 'Add a comment' }), body);
			await detail().getByRole('button', { name: 'Comment' }).click();
			const comment = detail().getByRole('article');
			await expect.element(comment).toBeVisible();
			// A decorative avatar has no role to query it by, so it's reached from its comment.
			const avatar = comment.element().querySelector('.avatar')!.getBoundingClientRect();

			expect(comment.element().getBoundingClientRect().height).toBeGreaterThan(avatar.height);
			expect(avatar.width).toBe(avatar.height);
		});
	});

	it('scrolls the table sideways on a narrow screen, from the keyboard too', async () => {
		await setup('', narrow);
		const region = page.getByRole('region', { name: 'All issues' });
		const scroller = region.element() as HTMLElement;
		expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
		expect(scroller.getBoundingClientRect().right).toBeLessThanOrEqual(narrow.width);

		// The region is the tab stop before the header's checkbox, the table's first control.
		await page.getByRole('checkbox', { name: 'Select this page' }).click();
		await userEvent.tab({ shift: true });
		await expect.element(region).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.poll(() => Math.abs(scroller.scrollLeft)).toBeGreaterThan(0);
	});

	describe('the list', () => {
		/** The text and tone of the status and priority Badges in the row whose title is `title`. */
		const badgesOf = (list: Locator, title: string) =>
			[2, 3].map((index) => {
				const badge = cellOf(list, title, index).querySelector(':scope > .badge');
				return [badge?.textContent.trim(), badge?.getAttribute('data-variant')];
			});

		it('shows statuses and priorities that need attention as toned Badges', async () => {
			const { list } = await setup('?sort=priority-asc');

			expect(badgesOf(list, 'DatePicker announces the wrong month in Safari')).toEqual([
				['In progress', 'accent'],
				['Urgent', 'danger']
			]);
			expect(badgesOf(list, 'Combobox loses its highlight when the list re-renders')).toEqual([
				['Done', 'success'],
				['High', 'warning']
			]);
		});

		it('shows other statuses and priorities as neutral Badges', async () => {
			const { list } = await setup('?status=backlog&priority=low');

			expect(badgesOf(list, 'Add a Rating component')).toEqual([
				['Backlog', 'neutral'],
				['Low', 'neutral']
			]);
		});

		it('filters by status and by priority', async () => {
			const { onnavigate, list } = await setup();
			await pickOption(page.getByRole('combobox', { name: 'Status' }), 'Canceled');
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?status=canceled', false);
			expect(column(list, 2)).toEqual(['Canceled', 'Canceled']);

			onnavigate.mockClear();
			await pickOption(page.getByRole('combobox', { name: 'Priority' }), 'Urgent');
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?status=canceled&priority=urgent', false);
		});

		it('filters by priority alone', async () => {
			const { list } = await setup('?priority=urgent');
			expect(column(list, 3)).toEqual(['Urgent', 'Urgent']);
		});

		it('has no violations with a filter’s listbox open', async () => {
			await setup();
			await page.getByRole('combobox', { name: 'Status' }).click();
			await expect.element(page.getByRole('listbox')).toBeVisible();
			await expectNoViolationsInEitherScheme();
			await userEvent.keyboard('{Escape}');

			await userEvent.type(page.getByRole('combobox', { name: 'Assignee' }), 'a');
			await expect.element(page.getByRole('listbox')).toBeVisible();
			await expectNoViolationsInEitherScheme();
		});

		it('clears every filter at once, keeping the project', async () => {
			const { onnavigate } = await setup(
				'?project=docs&status=canceled&priority=low&assignee=none&q=x&page=2'
			);
			await page.getByRole('button', { name: 'Clear filters' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?project=docs', false);
		});

		it('offers to clear filters only while one is set', async () => {
			await setup('?project=docs');
			await expect.element(page.getByRole('button', { name: 'Clear filters' })).toBeDisabled();
		});

		it('filters by assignee with a combobox, starting over at the first page', async () => {
			const { onnavigate, list } = await setup('?page=2');
			await userEvent.type(page.getByRole('combobox', { name: 'Assignee' }), 'Unass');
			await page.getByRole('option', { name: 'Unassigned' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?assignee=none', false);
			expect(column(list, 4)).toEqual(Array(column(list, 4).length).fill('Unassigned'));
		});

		it('searches as you type, replacing the history entry', async () => {
			const { onnavigate, list } = await setup();
			await userEvent.type(page.getByRole('searchbox', { name: 'Search issues' }), 'tooltip');
			expect(onnavigate).toHaveBeenLastCalledWith('?q=tooltip', true);
			expect(titles(list)).toEqual(['Tooltip flickers when the pointer crosses its gap']);
		});

		it('hides the search field’s label, as its place and icon say what it is', async () => {
			await setup();
			const search = page
				.getByRole('searchbox', { name: 'Search issues' })
				.element() as HTMLInputElement;

			expectVisuallyHidden(search.labels![0], search.closest('.search-field')!);
		});

		it('says when no issue matches', async () => {
			await setup('?q=nothing+like+this');
			await expect.element(page.getByText('No issues match these filters.')).toBeVisible();
		});

		it('sorts every issue before paging, starting over at the first page', async () => {
			const { onnavigate, list } = await setup('?page=2');
			await page.getByRole('button', { name: 'Title' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?sort=title-asc', false);
			expect(titles(list)[0]).toBe('Add a Rating component');
			expect(titles(list)).toEqual(titles(list).toSorted((a, b) => a.localeCompare(b)));
		});

		it('pages through the issues with links', async () => {
			const { onnavigate, list } = await setup();
			const first = titles(list);
			await page.getByRole('link', { name: 'Page 2' }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?page=2', false);
			await expect
				.element(page.getByRole('link', { name: 'Page 2' }))
				.toHaveAttribute('aria-current', 'page');
			expect(titles(list)).not.toEqual(first);
		});

		it('leaves a link clicked with a modifier key to the browser', async () => {
			const { onnavigate } = await setup();
			const link = page.getByRole('link', { name: 'CI takes eleven minutes' });
			const prevented = defaultsPrevented('click');
			stopClicks();
			await link.click({ modifiers: ['ControlOrMeta'] });
			expect(onnavigate).not.toHaveBeenCalled();
			expect(prevented()).toEqual([false]);
		});
	});

	it('leaves a link out of the app, back to the docs, to the browser', async () => {
		const { onnavigate } = await setup();
		const prevented = defaultsPrevented('click');
		stopClicks();
		await page.getByRole('link', { name: 'About this demo' }).click();
		expect(onnavigate).not.toHaveBeenCalled();
		expect(prevented()).toEqual([false]);
	});

	describe('the sidebar', () => {
		it('shows a project’s issues', async () => {
			const { onnavigate } = await setup();
			await page
				.getByRole('navigation', { name: 'Projects' })
				.getByRole('link', { name: /Tooling/ })
				.click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?project=tooling', false);
			await expect.element(page.getByRole('heading', { level: 1, name: 'Tooling' })).toBeVisible();
			await expect
				.element(
					page
						.getByRole('navigation', { name: 'Breadcrumb' })
						.getByRole('link', { name: 'Tooling' })
				)
				.toHaveAttribute('aria-current', 'page');
		});

		it('counts each project’s issues, and follows a delete', async () => {
			await setup('?issue=TL-2');
			const nav = page.getByRole('navigation', { name: 'Projects' });
			await expect.element(nav.getByRole('link', { name: 'Tooling 6' })).toBeVisible();
			await expect.element(nav.getByRole('link', { name: 'All issues 29' })).toBeVisible();

			await detail().getByRole('button', { name: 'Delete issue' }).click();
			await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
			await expect.element(nav.getByRole('link', { name: 'Tooling 5' })).toBeVisible();
			await expect.element(nav.getByRole('link', { name: 'All issues 28' })).toBeVisible();
		});

		it('marks the view shown as current', async () => {
			await setup('?assignee=maya');
			const nav = page.getByRole('navigation', { name: 'Projects' });
			await expect
				.element(nav.getByRole('link', { name: 'Assigned to me' }))
				.toHaveAttribute('aria-current', 'page');
			await expect
				.element(nav.getByRole('link', { name: /All issues/ }))
				.not.toHaveAttribute('aria-current');
		});

		it.each([
			['', 'All issues'],
			['?project=tooling', 'Tooling'],
			['?project=tooling&status=todo&page=2', 'Tooling'],
			['?assignee=maya&q=crash', 'Assigned to me']
		])('marks the sidebar link for %s as current, and no other', async (search, name) => {
			await setup(search);
			const nav = page.getByRole('navigation', { name: 'Projects' });
			await expect
				.element(nav.getByRole('link', { name: new RegExp(`^${name}`) }))
				.toHaveAttribute('aria-current', 'page');
			expect(nav.element().querySelectorAll('[aria-current]')).toHaveLength(1);
		});

		it('marks no sidebar link for a project’s issues assigned to me, which none links to', async () => {
			await setup('?project=tooling&assignee=maya');
			const nav = page.getByRole('navigation', { name: 'Projects' });
			await expect.element(nav.getByRole('link', { name: /Tooling/ })).toBeVisible();
			expect(nav.element().querySelectorAll('[aria-current]')).toHaveLength(0);
		});

		it('opens as a drawer on a narrow screen, with no violations, and closes on a link', async () => {
			const { onnavigate } = await setup('', narrow);
			const nav = page.getByRole('navigation', { name: 'Projects' });
			// Closed, the drawer is out of the accessibility tree, so its landmark isn't found.
			await expect.element(nav).not.toBeInTheDocument();
			await page.getByRole('button', { name: 'Projects' }).click();
			await expect.element(nav).toBeVisible();
			await expectNoViolationsInEitherScheme();

			await nav.getByRole('link', { name: /Tooling/ }).click();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?project=tooling', false);
			await expect.element(nav).not.toBeInTheDocument();
		});
	});

	describe('creating', () => {
		it('needs a title, then opens the new issue and says so', async () => {
			const { onnavigate } = await setup('?project=docs');
			await page.getByRole('button', { name: 'New issue' }).click();
			const dialog = page.getByRole('dialog', { name: 'New issue' });
			await expect.element(dialog).toBeVisible();
			await expectNoViolationsInEitherScheme();

			await dialog.getByRole('button', { name: 'Create issue' }).click();
			const title = dialog.getByRole('textbox', { name: 'Title' });
			await expect.element(title).toHaveAccessibleDescription('Give the issue a title.');
			await expect.element(title).toHaveFocus();

			await userEvent.type(title, 'Search the API reference');
			await pickOption(dialog.getByRole('combobox', { name: 'Priority' }), 'High');
			await dialog.getByRole('button', { name: 'Create issue' }).click();

			await expect.element(dialog).not.toBeInTheDocument();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?project=docs&issue=DOC-9', false);
			await expect.element(page.getByText('Created DOC-9.')).toBeVisible();
			await expect.element(toast('Created DOC-9.')).toHaveAttribute('data-variant', 'success');
			await expect
				.element(page.getByRole('heading', { level: 2, name: 'DOC-9 Search the API reference' }))
				.toBeVisible();
			await expect
				.element(detail().getByRole('combobox', { name: 'Priority' }))
				.toHaveTextContent('High');
		});

		it('creates the issue in the project, with the status and assignee picked', async () => {
			const { onnavigate } = await setup();
			await page.getByRole('button', { name: 'New issue' }).click();
			const dialog = page.getByRole('dialog', { name: 'New issue' });
			await expect
				.element(dialog.getByRole('combobox', { name: 'Project' }))
				.toHaveTextContent('Components');
			await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Version the docs');
			await pickOption(dialog.getByRole('combobox', { name: 'Project' }), 'Docs site');
			await pickOption(dialog.getByRole('combobox', { name: 'Status' }), 'In progress');
			await userEvent.type(dialog.getByRole('combobox', { name: 'Assignee' }), 'Amara');
			await page.getByRole('option', { name: 'Amara Diallo' }).click();
			await dialog.getByRole('button', { name: 'Create issue' }).click();

			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?issue=DOC-9', false);
			await expect
				.element(detail().getByRole('combobox', { name: 'Status' }))
				.toHaveTextContent('In progress');
			await expect
				.element(detail().getByRole('combobox', { name: 'Assignee' }))
				.toHaveValue('Amara Diallo');
		});

		it.each([
			['wide', wide],
			['narrow', narrow]
		])(
			'fits the form in its dialog on a %s screen, its fields clear of each other',
			async (_, viewport) => {
				// Wider than the dialog, so every field has to shrink to fit it.
				overrideToken('--ui-field-min-inline-size', '100rem');
				await setup('', viewport);
				await page.getByRole('button', { name: 'New issue' }).click();
				const dialog = page.getByRole('dialog', { name: 'New issue' });
				await expect.element(dialog).toBeVisible();

				expect(dialog.element().scrollWidth).toBe(dialog.element().clientWidth);
				expectApartWithin(fieldBoxes(dialog), dialog.element().getBoundingClientRect());
			}
		);

		it('sets the short fields two to a row on a wide screen, under a full-width title and description', async () => {
			await setup();
			await page.getByRole('button', { name: 'New issue' }).click();
			const dialog = page.getByRole('dialog', { name: 'New issue' });
			const box = (name: string) =>
				dialog
					.getByRole(name === 'Title' || name === 'Description' ? 'textbox' : 'combobox', { name })
					.element()
					.closest('[data-ui-field]')!;
			const form = box('Title').parentElement!.getBoundingClientRect();
			const [title, description, project, status] = [
				'Title',
				'Description',
				'Project',
				'Status'
			].map((name) => box(name).getBoundingClientRect());

			expect(title.width).toBeCloseTo(form.width, 0);
			expect(description.width).toBeCloseTo(form.width, 0);
			expect(project.top).toBeGreaterThan(description.bottom);
			expect(status.top).toBe(project.top);
			expect(status.left).toBeGreaterThan(project.right);
		});

		it('starts each time from an empty form, on the project the list shows', async () => {
			await setup('?project=tooling');
			const dialog = page.getByRole('dialog', { name: 'New issue' });
			await page.getByRole('button', { name: 'New issue' }).click();
			await dialog.getByRole('button', { name: 'Create issue' }).click();
			await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Half');
			await dialog.getByRole('button', { name: 'Cancel' }).click();

			await page.getByRole('button', { name: 'New issue' }).click();
			const title = dialog.getByRole('textbox', { name: 'Title' });
			await expect.element(title).toHaveValue('');
			await expect.element(title).not.toHaveAccessibleDescription();
			await expect
				.element(dialog.getByRole('combobox', { name: 'Project' }))
				.toHaveTextContent('Tooling');
		});
	});

	it('sizes the account menu’s avatar to its text, so its button is as tall as the header’s others', async () => {
		await setup();
		const account = page.getByRole('img', { name: 'Maya Okafor' });
		const menu = page.getByRole('button', { name: 'Maya Okafor' }).element();
		const avatar = account.element().getBoundingClientRect();

		expect(menu.getBoundingClientRect().height).toBe(
			page.getByRole('button', { name: 'New issue' }).element().getBoundingClientRect().height
		);
		expect(avatar.width).toBe(avatar.height);
	});

	it('marks the main actions primary and the destructive ones danger', async () => {
		await setup('?issue=TL-2');
		const expectVariant = (button: Locator, variant: string) =>
			expect.element(button).toHaveAttribute('data-variant', variant);
		const bulk = page.getByRole('toolbar', { name: 'Selected issues' });

		await expectVariant(page.getByRole('button', { name: 'New issue' }), 'primary');
		await expectVariant(detail().getByRole('button', { name: 'Save description' }), 'primary');
		await expectVariant(detail().getByRole('button', { name: 'Comment' }), 'primary');
		await expectVariant(bulk.getByRole('button', { name: 'Delete' }), 'danger');
		await expectVariant(detail().getByRole('button', { name: 'Delete issue' }), 'danger');
		await expectVariant(bulk.getByRole('button', { name: 'Mark as done' }), 'default');

		await detail().getByRole('button', { name: 'Delete issue' }).click();
		const alert = page.getByRole('alertdialog', { name: 'Delete TL-2?' });
		await expectVariant(alert.getByRole('button', { name: 'Delete' }), 'danger');
		await expectVariant(alert.getByRole('button', { name: 'Cancel' }), 'default');
		await alert.getByRole('button', { name: 'Cancel' }).click();

		await page.getByRole('button', { name: 'New issue' }).click();
		const dialog = page.getByRole('dialog', { name: 'New issue' });
		await expectVariant(dialog.getByRole('button', { name: 'Create issue' }), 'primary');
		await expectVariant(dialog.getByRole('button', { name: 'Cancel' }), 'default');
	});

	describe('deleting', () => {
		it('deletes the open issue once the alert dialog confirms it', async () => {
			const { onnavigate, list } = await setup('?issue=TL-2');
			await detail().getByRole('button', { name: 'Delete issue' }).click();
			const alert = page.getByRole('alertdialog', { name: 'Delete TL-2?' });
			await alert.getByRole('button', { name: 'Delete' }).click();
			await expect.element(page.getByText('Deleted TL-2.')).toBeVisible();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('', false);
			await expect
				.element(page.getByRole('heading', { level: 1, name: 'All issues' }))
				.toHaveFocus();
			expect(titles(list)).not.toContain('CI takes eleven minutes');
		});

		it('keeps the issue when the alert dialog is cancelled', async () => {
			await setup('?issue=TL-2');
			await detail().getByRole('button', { name: 'Delete issue' }).click();
			const alert = page.getByRole('alertdialog', { name: 'Delete TL-2?' });
			await expect.element(alert).toHaveAccessibleDescription("This can't be undone.");
			await alert.getByRole('button', { name: 'Cancel' }).click();
			await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
			await expect
				.element(page.getByRole('link', { name: 'CI takes eleven minutes' }))
				.toBeVisible();
		});

		// Firefox's page crashes when this alert dialog, or the labels list, closes after axe has run
		// over it inside the app; the AlertDialog component alone, and the app's other dialogs, survive
		// the same. No bug is filed yet, so these checks run in Chromium and WebKit only.
		it.skipIf(server.browser === 'firefox')(
			'asks before deleting the selected issues, with no violations, and keeps them when cancelled',
			async () => {
				await setup();
				await page.getByRole('checkbox', { name: 'Select TL-2' }).click();
				await page
					.getByRole('toolbar', { name: 'Selected issues' })
					.getByRole('button', { name: 'Delete' })
					.click();
				const alert = page.getByRole('alertdialog', { name: 'Delete TL-2?' });
				await expect.element(alert).toBeVisible();
				await expectNoViolationsInEitherScheme();

				await alert.getByRole('button', { name: 'Cancel' }).click();
				await expect.element(alert).not.toBeInTheDocument();
				await expect.element(page.getByRole('checkbox', { name: 'Select TL-2' })).toBeChecked();
			}
		);

		it('leaves another issue open when it deletes the selected ones', async () => {
			const { onnavigate } = await setup('?issue=CMP-5');
			await page.getByRole('checkbox', { name: 'Select TL-2' }).click();
			await page
				.getByRole('toolbar', { name: 'Selected issues' })
				.getByRole('button', { name: 'Delete' })
				.click();
			await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
			await expect.element(page.getByText('Deleted TL-2.')).toBeVisible();
			expect(onnavigate).not.toHaveBeenCalled();
			await expect.element(page.getByRole('heading', { level: 2, name: /^CMP-5 / })).toBeVisible();
		});

		it('deletes the selected issues, and lets go of them', async () => {
			const { list } = await setup();
			await page.getByRole('checkbox', { name: 'Select TL-2' }).click();
			await page.getByRole('checkbox', { name: 'Select DOC-1' }).click();
			await page
				.getByRole('toolbar', { name: 'Selected issues' })
				.getByRole('button', { name: 'Delete' })
				.click();
			const alert = page.getByRole('alertdialog', { name: 'Delete 2 issues?' });
			await alert.getByRole('button', { name: 'Delete' }).click();
			await expect.element(page.getByText('Deleted 2 issues.')).toBeVisible();
			await expect.element(toast('Deleted 2 issues.')).toHaveAttribute('data-variant', 'neutral');
			expect(titles(list)).not.toContain('CI takes eleven minutes');
			expect(titles(list)).not.toContain('Landing page cards take too long to render');
			await expect.element(page.getByRole('button', { name: 'Mark as done' })).toBeDisabled();
			await expect
				.element(page.getByRole('checkbox', { name: 'Select this page' }))
				.not.toBeChecked();
		});
	});

	it('keeps what’s selected on other pages while a page is selected and cleared', async () => {
		const { onnavigate } = await setup('?page=2');
		const first = bodyRowsOf(page.getByRole('table'))[0].getByRole('checkbox');
		await first.click();
		await expect.element(page.getByText('1 selected')).toBeVisible();
		await page.getByRole('link', { name: 'Page 1' }).click();
		expect(onnavigate).toHaveBeenCalledExactlyOnceWith('', false);

		const all = page.getByRole('checkbox', { name: 'Select this page' });
		await all.click();
		await expect.element(page.getByText('11 selected')).toBeVisible();
		await all.click();
		await expect.element(page.getByText('1 selected')).toBeVisible();
	});

	it('marks the selected issues done, and selects a whole page', async () => {
		const { list } = await setup();
		const all = page.getByRole('checkbox', { name: 'Select this page' });
		await page.getByRole('checkbox', { name: 'Select TL-2' }).click();
		await expect.element(all).toBePartiallyChecked();
		await expect.element(page.getByText('1 selected')).toBeVisible();

		await all.click();
		await expect.element(all).toBeChecked();
		await expect.element(page.getByText('10 selected')).toBeVisible();

		await page.getByRole('button', { name: 'Mark as done' }).click();
		await expect.element(page.getByText('Marked 10 issues as done.')).toBeVisible();
		await expect
			.element(toast('Marked 10 issues as done.'))
			.toHaveAttribute('data-variant', 'success');
		await expect.element(all).not.toBeChecked();
		// Marking them changed them, so they're still the ten most recently updated.
		expect(column(list, 2)).toEqual(Array(10).fill('Done'));
	});

	describe('the command palette', () => {
		it('shows its shortcut in the Commands button, which keeps its name', async () => {
			// Playwright's WebKit reports a Mac on every platform.
			stubUserAgent(
				'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
			);
			await setup();
			const commands = page.getByRole('button', { name: 'Commands', exact: true });

			await expect.element(commands).toHaveTextContent('Commands Ctrl K');
			await expect.element(commands).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K');
		});

		it('shows ⌘ in the shortcut on an Apple platform', async () => {
			// Stands in for an Apple platform in every engine.
			stubUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15');
			await setup();
			const commands = page.getByRole('button', { name: 'Commands', exact: true });

			await expect.element(commands).toHaveTextContent('Commands ⌘Command K');
			await expect.element(commands).toHaveAccessibleName('Commands');
		});

		it('fits the Commands button and its shortcut in the header on a narrow screen', async () => {
			// Playwright's WebKit reports a Mac, so pin the wider Ctrl spelling the test measures.
			stubUserAgent(
				'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
			);
			await setup('', narrow);
			const commands = page.getByRole('button', { name: 'Commands', exact: true });

			await expect.element(commands).toHaveTextContent('Commands Ctrl K');
			const header = page.getByRole('banner').element();
			expect(header.scrollWidth).toBe(header.clientWidth);
			expect(header.getBoundingClientRect().right).toBeLessThanOrEqual(narrow.width);
		});

		it('opens an issue, with no violations while it’s open, and takes focus to it', async () => {
			const { onnavigate } = await setup();
			await userEvent.keyboard('{Control>}k{/Control}');
			const palette = page.getByRole('dialog', { name: 'Commands' });
			await expect.element(palette).toBeVisible();
			await expectNoViolationsInEitherScheme();

			await userEvent.type(palette.getByRole('combobox'), 'CMP-5');
			await userEvent.keyboard('{Enter}');
			await expect.element(palette).not.toBeInTheDocument();
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?issue=CMP-5', false);
			await expect.element(page.getByRole('heading', { level: 2, name: /^CMP-5 / })).toHaveFocus();
		});

		it('spans its search across the dialog', async () => {
			await setup();
			await userEvent.keyboard('{Control>}k{/Control}');
			const palette = page.getByRole('dialog', { name: 'Commands' });
			const field = palette.getByRole('combobox').element().closest('[data-ui-field]')!;
			expect(field.getBoundingClientRect().width).toBeCloseTo(
				contentWidth(field.parentElement!),
				0
			);
		});

		it('opens with ⌘K too, empty each time, and goes to a project or every project', async () => {
			const { onnavigate } = await setup('?project=docs');
			const palette = page.getByRole('dialog', { name: 'Commands' });
			await userEvent.keyboard('{Meta>}k{/Meta}');
			await userEvent.type(palette.getByRole('combobox'), 'Tooling');
			await userEvent.keyboard('{Enter}');
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?project=tooling', false);

			await userEvent.keyboard('{Meta>}k{/Meta}');
			await expect.element(palette.getByRole('combobox')).toHaveValue('');
			await userEvent.type(palette.getByRole('combobox'), 'All issues');
			await userEvent.keyboard('{Enter}');
			expect(onnavigate.mock.calls).toEqual([
				['?project=tooling', false],
				['', false]
			]);
		});

		it('shows the issues assigned to me, and switches the theme', async () => {
			const { onnavigate } = await setup('?page=2');
			const palette = page.getByRole('dialog', { name: 'Commands' });
			await userEvent.keyboard('{Control>}k{/Control}');
			await userEvent.type(palette.getByRole('combobox'), 'assigned to me');
			await userEvent.keyboard('{Enter}');
			expect(onnavigate).toHaveBeenCalledExactlyOnceWith('?assignee=maya', false);

			await userEvent.keyboard('{Control>}k{/Control}');
			await userEvent.type(palette.getByRole('combobox'), 'dark theme');
			await userEvent.keyboard('{Enter}');
			expect(shownScheme()).toBe('dark');
			expect(localStorage.getItem('color-scheme')).toBe('dark');
		});

		it('switches the layout’s direction, and offers to switch it back', async () => {
			await setup();
			const palette = page.getByRole('dialog', { name: 'Commands' });
			await userEvent.keyboard('{Control>}k{/Control}');
			await userEvent.type(palette.getByRole('combobox'), 'right to left');
			await userEvent.keyboard('{Enter}');
			expect(document.documentElement.dir).toBe('rtl');

			await userEvent.keyboard('{Control>}k{/Control}');
			await expect
				.element(palette.getByRole('option', { name: 'Lay out left to right' }))
				.toBeInTheDocument();
		});

		it('starts a new issue', async () => {
			await setup();
			await userEvent.keyboard('{Control>}k{/Control}');
			await userEvent.type(
				page.getByRole('dialog', { name: 'Commands' }).getByRole('combobox'),
				'New issue'
			);
			await userEvent.keyboard('{Enter}');
			await expect.element(page.getByRole('dialog', { name: 'New issue' })).toBeVisible();
		});
	});

	describe('the account menu', () => {
		it('has no violations while it’s open', async () => {
			await setup();
			await page.getByRole('button', { name: 'Maya Okafor' }).click();
			await expect.element(page.getByRole('menu')).toBeVisible();
			await expectNoViolationsInEitherScheme();
		});

		it('lays the page out right to left, until the app unmounts', async () => {
			const { unmount } = await render(IssueTrackerFixture, {});
			await page.getByRole('button', { name: 'Maya Okafor' }).click();
			await page.getByRole('menuitemcheckbox', { name: 'Right to left' }).click();
			expect(document.documentElement.dir).toBe('rtl');
			await unmount();
			expect(document.documentElement.hasAttribute('dir')).toBe(false);
		});

		// Here rather than in the route test, which loads the docs' styles: they set a scheme too.
		it('follows the system’s dark scheme until a theme is chosen', async () => {
			await emulateColorScheme('dark');
			await setup();
			expect(shownScheme()).toBe('dark');
		});

		it('switches the theme, and keeps the choice', async () => {
			await setup();
			await page.getByRole('button', { name: 'Maya Okafor' }).click();
			await page.getByRole('menuitemradio', { name: 'Dark theme' }).click();
			expect(shownScheme()).toBe('dark');
			expect(localStorage.getItem('color-scheme')).toBe('dark');
		});

		it('shows the theme saved on an earlier visit', async () => {
			localStorage.setItem('color-scheme', 'dark');
			await setup();
			await page.getByRole('button', { name: 'Maya Okafor' }).click();
			await expect.element(page.getByRole('menuitemradio', { name: 'Dark theme' })).toBeChecked();
		});
	});
});
