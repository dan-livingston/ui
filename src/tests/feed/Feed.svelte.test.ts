import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Feed, type FeedArticleIds, type FeedItem } from '#lib';
import { addToBody, betweenButtons, shadowTarget } from '../fixtures/add-to-body.js';
import FeedFixture from '../fixtures/FeedFixture.svelte';
import { expectFocus, focusByTab } from '../fixtures/focus.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { posts } from '../fixtures/posts.js';
import { scrolledPage, unscrolledPage } from '../fixtures/scroll.js';
import { frames } from '../fixtures/wait.js';

type FixtureProps = ComponentProps<typeof FeedFixture>;

async function setup(props: Partial<FixtureProps> = {}, target?: HTMLElement) {
	const result = await render(FeedFixture, {
		props: { label: 'News', items: posts(3), ...props },
		target
	});
	const feed = page.getByRole('feed', { name: 'News' });
	const article = (name: string) => page.getByRole('article', { name, exact: true });
	return { ...result, feed, article };
}

/** A tall block that pushes whatever is rendered after it below the viewport. */
const pushedDown = () => {
	addToBody('<div style="block-size: 300vh"></div>');
	// An earlier test can leave the page scrolled down to where the feed now lands.
	document.scrollingElement!.scrollTo(0, 0);
	return addToBody('<div></div>') as HTMLElement;
};

const valueSnippet = createRawSnippet((item: () => FeedItem, ids: () => FeedArticleIds) => ({
	render: () => `<h2 id="${ids().label}">${item().value}</h2>`
}));

const unlabelledSnippet = createRawSnippet((item: () => FeedItem) => ({
	render: () => `<p>${item().value}</p>`
}));

describe('Feed', () => {
	it('renders a named feed of articles', async () => {
		const { feed } = await setup();

		await expect.element(feed).toBeInTheDocument();
		expect(feed.getByRole('article').all()).toHaveLength(3);
	});

	it('takes its name from a visible label through aria-labelledby', async () => {
		addToBody('<h1 id="news-heading">Latest news</h1>');
		await setup({ label: undefined, 'aria-labelledby': 'news-heading' });

		const feed = page.getByRole('feed');
		await expect.element(feed).toHaveAccessibleName('Latest news');
		await expect.element(feed).not.toHaveAttribute('aria-label');
	});

	it('names each article by its label and describes it by its main content', async () => {
		const { article } = await setup({ withLink: true });

		await expect.element(article('Post 2')).toHaveAccessibleDescription('Body of post 2.');
	});

	it('gives each article its position and the total', async () => {
		const { article } = await setup({ total: 10 });

		for (const position of [1, 2, 3]) {
			const element = article(`Post ${position}`);
			await expect.element(element).toHaveAttribute('aria-posinset', String(position));
			await expect.element(element).toHaveAttribute('aria-setsize', '10');
		}
	});

	it('gives a set size of -1 while the total is unknown', async () => {
		const { article } = await setup();

		await expect.element(article('Post 1')).toHaveAttribute('aria-setsize', '-1');
	});

	it('renumbers the articles when more are added before them', async () => {
		const { article, rerender } = await setup();

		await rerender({ items: [...posts(1, 0), ...posts(3)] });

		await expect.element(article('Post 0')).toHaveAttribute('aria-posinset', '1');
		await expect.element(article('Post 3')).toHaveAttribute('aria-posinset', '4');
		await expect.element(article('Post 3')).toHaveAccessibleDescription('Body of post 3.');
	});

	it('marks the feed busy only while busy', async () => {
		const { feed, rerender } = await setup({ busy: true });

		await expect.element(feed).toHaveAttribute('aria-busy', 'true');
		await rerender({ busy: false });
		await expect.element(feed).toHaveAttribute('aria-busy', 'false');
	});

	it('puts every article in the tab order', async () => {
		const { article } = await setup();
		await focusByTab(article('Post 1'));

		await userEvent.tab();

		await expect.element(article('Post 2')).toHaveFocus();
	});

	it('moves to the next and previous article with Page Down and Page Up', async () => {
		const { article } = await setup();
		const expectUnscrolled = unscrolledPage();
		await focusByTab(article('Post 1'));

		await userEvent.keyboard('{PageDown}');
		await expect.element(article('Post 2')).toHaveFocus();
		await userEvent.keyboard('{PageDown}');
		await expect.element(article('Post 3')).toHaveFocus();
		await userEvent.keyboard('{PageUp}');
		await expect.element(article('Post 2')).toHaveFocus();
		await expectUnscrolled();
	});

	it('moves on from a control inside an article', async () => {
		const { article } = await setup({ withLink: true });
		await userEvent.click(page.getByRole('link', { name: 'Read Post 2' }));

		await userEvent.keyboard('{PageDown}');
		await expect.element(article('Post 3')).toHaveFocus();
		await userEvent.click(page.getByRole('link', { name: 'Read Post 2' }));
		await userEvent.keyboard('{PageUp}');
		await expect.element(article('Post 1')).toHaveFocus();
	});

	it('leaves Page Down on the last article to the browser, which scrolls', async () => {
		const { article } = await setup();
		const position = scrolledPage();
		await userEvent.click(article('Post 3'));
		const [, top] = position();

		await userEvent.keyboard('{PageDown}');

		await expect.element(article('Post 3')).toHaveFocus();
		await expect.poll(() => position()[1]).toBeGreaterThan(top);
	});

	it('leaves Page Up on the first article to the browser, which scrolls', async () => {
		const { article } = await setup();
		await userEvent.click(article('Post 1'));
		const position = scrolledPage();
		const [, top] = position();

		await userEvent.keyboard('{PageUp}');

		await expect.element(article('Post 1')).toHaveFocus();
		await expect.poll(() => position()[1]).toBeLessThan(top);
	});

	it('moves past the feed with Control+End and before it with Control+Home', async () => {
		addToBody('<button type="button">Far before</button>');
		const { article } = await setup({ withLink: true }, betweenButtons());
		addToBody('<button type="button">Far after</button>');
		await userEvent.click(article('Post 2'));
		// WebKit doesn't scroll for Control+End, so whether the feed kept the page from scrolling
		// can't be seen in every engine.
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Control>}{End}{/Control}');
		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		expect(allowed()).toBe(false);

		await userEvent.click(page.getByRole('link', { name: 'Read Post 2' }));
		await userEvent.keyboard('{Control>}{Home}{/Control}');
		await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
	});

	it('skips what Tab skips when moving past the feed', async () => {
		const target = addToBody('<div></div>') as HTMLElement;
		addToBody('<button type="button" hidden>Hidden</button>');
		addToBody('<button type="button" tabindex="-1">Programmatic</button>');
		addToBody('<button type="button" disabled>Disabled</button>');
		addToBody('<button type="button">After</button>');
		const { article } = await setup({}, target);
		await userEvent.click(article('Post 1'));

		await userEvent.keyboard('{Control>}{End}{/Control}');

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('moves past the feed to the radio button Tab reaches in a group', async () => {
		const target = addToBody('<div></div>') as HTMLElement;
		addToBody(
			'<div><input type="radio" name="sort" aria-label="Newest"><input type="radio" name="sort" aria-label="Oldest" checked></div>'
		);
		const { article } = await setup({}, target);
		await userEvent.click(article('Post 1'));

		await userEvent.keyboard('{Control>}{End}{/Control}');

		await expect.element(page.getByRole('radio', { name: 'Oldest' })).toHaveFocus();
	});

	it('moves past the feed to the next element in document order before one with a positive tabindex', async () => {
		const target = addToBody('<div></div>') as HTMLElement;
		addToBody('<button type="button">After</button>');
		addToBody('<button type="button" tabindex="1">First in tab order</button>');
		const { article } = await setup({}, target);
		await userEvent.click(article('Post 1'));

		await userEvent.keyboard('{Control>}{End}{/Control}');

		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('leaves Control+End to the browser when only a positive tabindex follows the feed', async () => {
		const target = addToBody('<div></div>') as HTMLElement;
		addToBody('<button type="button" tabindex="1">First in tab order</button>');
		const { article } = await setup({}, target);
		await userEvent.click(article('Post 1'));
		// WebKit doesn't scroll for Control+End, so the browser's action can't be seen in every engine.
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Control>}{End}{/Control}');

		expect(allowed()).toBe(true);
		await expect.element(article('Post 1')).toHaveFocus();
	});

	it('moves before the feed to the last positive tabindex when nothing in document order comes before it', async () => {
		addToBody('<button type="button" tabindex="1">First</button>');
		addToBody('<button type="button" tabindex="2">Second</button>');
		const { article } = await setup({}, addToBody('<div></div>') as HTMLElement);
		await userEvent.click(article('Post 1'));

		await userEvent.keyboard('{Control>}{Home}{/Control}');

		await expect.element(page.getByRole('button', { name: 'Second' })).toHaveFocus();
	});

	it('moves before the feed past a focusable element around it', async () => {
		addToBody('<button type="button">Before</button>');
		const scroller = addToBody('<div tabindex="0" aria-label="Scroller"><div></div></div>');
		const { article } = await setup({}, scroller.firstElementChild as HTMLElement);
		await userEvent.click(article('Post 1'));

		await userEvent.keyboard('{Control>}{Home}{/Control}');

		await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
	});

	it('moves past and before the feed inside a shadow root', async () => {
		const { target } = shadowTarget();
		target.insertAdjacentHTML('beforebegin', '<button type="button">Before</button>');
		target.insertAdjacentHTML('afterend', '<button type="button">After</button>');
		const { article } = await setup({}, target);
		await userEvent.click(article('Post 2'));

		await userEvent.keyboard('{Control>}{End}{/Control}');
		await expectFocus(page.getByRole('button', { name: 'After' }));
		await userEvent.click(article('Post 2'));
		await userEvent.keyboard('{Control>}{Home}{/Control}');
		await expectFocus(page.getByRole('button', { name: 'Before' }));
	});

	it('leaves Control+End to the browser when nothing comes after the feed', async () => {
		const { article } = await setup();
		await userEvent.click(article('Post 1'));
		// WebKit doesn't scroll for Control+End, so the browser's action can't be seen in every engine.
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Control>}{End}{/Control}');

		expect(allowed()).toBe(true);
		await expect.element(article('Post 1')).toHaveFocus();
	});

	it('leaves Control+Home to the browser when nothing comes before the feed', async () => {
		const { article } = await setup();
		await userEvent.click(article('Post 1'));
		// WebKit doesn't scroll for Control+Home, so the browser's action can't be seen in every engine.
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Control>}{Home}{/Control}');

		expect(allowed()).toBe(true);
		await expect.element(article('Post 1')).toHaveFocus();
	});

	it('leaves Page Down, Page Up, Control+Home and Control+End to a text field', async () => {
		await setup({ withField: true }, betweenButtons());
		const field = page.getByRole('textbox', { name: 'Reply to Post 2' });
		await userEvent.click(field);
		await userEvent.keyboard('Hi');
		// Page Down and Up move a single-line field's caret differently in each engine, if at all.
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{PageDown}');
		expect(allowed()).toBe(true);
		await userEvent.keyboard('{PageUp}');
		expect(allowed()).toBe(true);
		await userEvent.keyboard('{Control>}{Home}{/Control}x{Control>}{End}{/Control}y');
		await expect.element(field).toHaveValue('xHiy');
		await expect.element(field).toHaveFocus();
	});

	it('leaves a key to a widget inside an article that handles it', async () => {
		await setup({ withButton: true });
		const like = page.getByRole('button', { name: 'Like Post 1' });
		await userEvent.click(like);

		await userEvent.keyboard('{PageDown}');

		await expect.element(like).toHaveFocus();
	});

	it.each(['Alt', 'Shift', 'Meta', 'Control'])(
		'leaves Page Down held with %s to the browser',
		async (modifier) => {
			const { article } = await setup();
			await userEvent.click(article('Post 1'));
			// A modified Page Down's default action, such as switching tabs, can't be observed here.
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(`{${modifier}>}{PageDown}`);
			expect(allowed()).toBe(true);
			await userEvent.keyboard(`{/${modifier}}`);

			await expect.element(article('Post 1')).toHaveFocus();
		}
	);

	it('runs a consumer keydown handler first, which can keep focus from moving', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => event.preventDefault());
		const { article } = await setup({ onkeydown });
		await userEvent.click(article('Post 1'));

		await userEvent.keyboard('{PageDown}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'PageDown' }));
		await expect.element(article('Post 1')).toHaveFocus();
	});

	it('asks for more articles once the last one is in view', async () => {
		const onloadmore = vi.fn();
		const { article } = await setup({ onloadmore }, pushedDown());

		// Scrolling an element into view places it at the viewport's edge exactly, which a wheel,
		// scrolling by deltas each engine sizes differently, can't.
		// Give an observer that would wrongly report the hidden article time to do so.
		await frames();
		expect(onloadmore).not.toHaveBeenCalled();
		article('Post 2').element().scrollIntoView({ block: 'end' });
		await frames();
		expect(onloadmore).not.toHaveBeenCalled();

		article('Post 3').element().scrollIntoView();

		await expect.poll(() => onloadmore).toHaveBeenCalledExactlyOnceWith();
	});

	it('asks for more articles when Page Down brings focus to the last one', async () => {
		const onloadmore = vi.fn();
		// A viewport apart, an article is in view only alone.
		const { article } = await setup({ onloadmore, style: 'row-gap: 100vh' }, pushedDown());
		await userEvent.click(article('Post 1'));
		await frames();
		expect(onloadmore).not.toHaveBeenCalled();

		await userEvent.keyboard('{PageDown}{PageDown}');

		await expect.element(article('Post 3')).toHaveFocus();
		await expect.poll(() => onloadmore).toHaveBeenCalledExactlyOnceWith();
	});

	it('asks again once the articles it asked for are added', async () => {
		const onloadmore = vi.fn();
		const { rerender } = await setup({ onloadmore });
		await expect.poll(() => onloadmore).toHaveBeenCalledExactlyOnceWith();

		await rerender({ items: posts(4) });

		await expect.poll(() => onloadmore.mock.calls).toEqual([[], []]);
	});

	it('waits while busy, and asks once no longer busy', async () => {
		const onloadmore = vi.fn();
		const { rerender } = await setup({ onloadmore, busy: true });
		await frames();
		expect(onloadmore).not.toHaveBeenCalled();

		await rerender({ busy: false });

		await expect.poll(() => onloadmore).toHaveBeenCalledExactlyOnceWith();
	});

	it('stops watching the last article once busy', async () => {
		const onloadmore = vi.fn();
		const { article, rerender } = await setup({ onloadmore }, pushedDown());
		await frames();

		await rerender({ busy: true });
		// Scrolling an element into view places it at the viewport's edge exactly.
		article('Post 3').element().scrollIntoView();
		await frames();

		expect(onloadmore).not.toHaveBeenCalled();
	});

	it('asks for nothing once the feed holds the total', async () => {
		const onloadmore = vi.fn();
		const { article, rerender } = await setup({ onloadmore, total: 4 }, pushedDown());
		await frames();

		await rerender({ items: posts(4) });
		// Scrolling an element into view places it at the viewport's edge exactly.
		article('Post 3').element().scrollIntoView();
		await frames();

		expect(onloadmore).not.toHaveBeenCalled();
	});

	it('moves between the articles of a nested feed without moving the outer feed', async () => {
		const { article } = await setup({ withComments: true });
		await userEvent.click(article('Comment 1'));

		await userEvent.keyboard('{PageDown}');

		await expect.element(article('Comment 2')).toHaveFocus();
	});

	it('moves on to the outer feed’s next article with Page Down from a nested feed’s last', async () => {
		const { article } = await setup({ withComments: true });
		await userEvent.click(article('Comment 2'));

		await userEvent.keyboard('{PageDown}');

		await expect.element(article('Post 2')).toHaveFocus();
	});

	it('moves past a nested feed with Control+End, to what Tab reaches after it', async () => {
		const { article } = await setup({ withComments: true });
		await userEvent.click(article('Comment 1'));

		await userEvent.keyboard('{Control>}{End}{/Control}');

		await expect.element(article('Post 2')).toHaveFocus();
	});

	it('warns when an article holds no element with its label ID', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		onTestFinished(() => warn.mockRestore());

		await render(Feed, { items: posts(1), article: unlabelledSnippet });

		expect(warn).toHaveBeenCalledExactlyOnceWith(
			'Feed: the article for "post-1" holds no element with ids.label as its id, so it has no name.'
		);
	});

	it('doesn’t warn when every article holds its label', async () => {
		const warn = vi.spyOn(console, 'warn');
		onTestFinished(() => warn.mockRestore());

		await setup();

		expect(warn).not.toHaveBeenCalled();
	});

	it('puts other attributes and class on the feed and binds it as ref', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(Feed, {
			items: posts(1),
			article: valueSnippet,
			id: 'news',
			'data-test': 'news',
			class: ['mine', { hidden: false }],
			style: 'max-inline-size: 30rem',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		const element = page.getByRole('feed').element() as HTMLDivElement;
		expect(element.id).toBe('news');
		expect(element.dataset.test).toBe('news');
		expect([...element.classList]).toEqual(expect.arrayContaining(['feed', 'mine']));
		expect(element.style.maxInlineSize).toBe('30rem');
		expect(ref).toBe(element);
	});
});
