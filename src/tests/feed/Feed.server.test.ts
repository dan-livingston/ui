import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import FeedFixture from '../fixtures/FeedFixture.svelte';
import { posts } from '../fixtures/posts.js';
import { byId, elementIds, has, isTag, one, serverElements } from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof FeedFixture>> = {}) {
	const { body } = render(FeedFixture, { props: { label: 'News', items: posts(3), ...props } });
	const elements = serverElements(body);
	return {
		elements,
		feed: () => one(elements, has('role', 'feed')),
		articles: () => elements.filter(isTag('article'))
	};
}

describe('Feed on the server', () => {
	it('renders a named feed of focusable articles, not busy', () => {
		const { feed, articles } = renderOnServer();

		expect(feed().attributes).toMatchObject({ 'aria-label': 'News', 'aria-busy': 'false' });
		expect(articles().map(({ attributes }) => attributes.tabindex)).toEqual(['0', '0', '0']);
	});

	it('labels and describes each article by its content', () => {
		const { elements, articles } = renderOnServer();

		const [, second] = articles();
		expect(byId(elements, second.attributes['aria-labelledby']).text).toBe('Post 2');
		expect(byId(elements, second.attributes['aria-describedby']).text).toBe('Body of post 2.');
	});

	it('gives each article its position, with a set size of -1 while the total is unknown', () => {
		const { articles } = renderOnServer();

		expect(articles().map(({ attributes }) => attributes['aria-posinset'])).toEqual([
			'1',
			'2',
			'3'
		]);
		expect(articles().map(({ attributes }) => attributes['aria-setsize'])).toEqual([
			'-1',
			'-1',
			'-1'
		]);
	});

	it('gives each article the total as its set size when known', () => {
		const { articles } = renderOnServer({ total: 12 });

		expect(articles().map(({ attributes }) => attributes['aria-setsize'])).toEqual([
			'12',
			'12',
			'12'
		]);
	});

	it('marks a busy feed', () => {
		const { feed } = renderOnServer({ busy: true });

		expect(feed().attributes['aria-busy']).toBe('true');
	});

	it('names the feed by a visible label through aria-labelledby', () => {
		const { feed } = renderOnServer({ label: undefined, 'aria-labelledby': 'news-heading' });

		expect(feed().attributes['aria-labelledby']).toBe('news-heading');
		expect(feed().attributes).not.toHaveProperty('aria-label');
	});

	it('gives two instances distinct IDs', () => {
		const { elements } = renderOnServer({ copies: 2 });

		const ids = elementIds(elements);
		expect(ids).toHaveLength(12);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the feed', () => {
		const { feed } = renderOnServer({ id: 'news', 'data-test': 'news' });

		expect(feed().attributes).toMatchObject({ id: 'news', 'data-test': 'news' });
	});
});
