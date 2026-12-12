import type { FeedItem } from '#lib';

/** A feed article for tests: a title and a body. */
export interface Post extends FeedItem {
	title: string;
	body: string;
}

/** Post `number`, titled "Post <number>". */
export const post = (number: number): Post => ({
	value: `post-${number}`,
	title: `Post ${number}`,
	body: `Body of post ${number}.`
});

/** Posts numbered from `first`, `count` of them. */
export const posts = (count: number, first = 1): Post[] =>
	Array.from({ length: count }, (_, index) => post(first + index));
