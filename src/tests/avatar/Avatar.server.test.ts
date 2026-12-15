import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AvatarFixture from '../fixtures/AvatarFixture.svelte';
import { picture } from '../fixtures/images.js';
import {
	hasAttribute,
	hasClass,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof AvatarFixture>;

const renderElements = (props: FixtureProps = {}) =>
	serverElements(render(AvatarFixture, { props }).body);

const avatarIn = (elements: ServerElement[]) => one(elements, hasClass('avatar'));

describe('Avatar on the server', () => {
	it('renders an image named by the name, showing the initials', () => {
		const elements = renderElements();

		expect(avatarIn(elements).attributes).toMatchObject({
			role: 'img',
			'aria-label': 'Ada Lovelace'
		});
		expect(avatarIn(elements).attributes).not.toHaveProperty('aria-hidden');
		expect(one(elements, hasClass('initials')).text).toBe('AL');
		expect(elements.filter(isTag('img'))).toEqual([]);
	});

	it('renders the picture over the initials, with no text of its own', () => {
		const elements = renderElements({ src: picture() });
		const image = one(elements, isTag('img'));

		expect(image.attributes).toMatchObject({ src: picture(), alt: '' });
		expect(one(elements, hasClass('initials')).text).toBe('AL');
	});

	it('renders no picture for an empty source', () => {
		expect(renderElements({ src: '' }).filter(isTag('img'))).toEqual([]);
	});

	it('renders initials the consumer sets', () => {
		expect(one(renderElements({ initials: 'Dr' }), hasClass('initials')).text).toBe('Dr');
	});

	it('renders a decorative avatar hidden, with no role or name', () => {
		const { attributes } = avatarIn(renderElements({ decorative: true }));

		expect(attributes['aria-hidden']).toBe('true');
		expect(attributes).not.toHaveProperty('role');
		expect(attributes).not.toHaveProperty('aria-label');
	});

	it('renders an avatar whose name is empty hidden, with no role or name', () => {
		const { attributes } = avatarIn(renderElements({ name: '' }));

		expect(attributes['aria-hidden']).toBe('true');
		expect(attributes).not.toHaveProperty('role');
	});

	it('renders no initials while the name and initials are empty', () => {
		expect(renderElements({ name: '' }).filter(hasClass('initials'))).toEqual([]);
	});

	it('renders an avatar whose name is empty as an image named by aria-labelledby', () => {
		const { attributes } = avatarIn(renderElements({ name: '', 'aria-labelledby': 'author' }));

		expect(attributes).toMatchObject({ role: 'img', 'aria-labelledby': 'author' });
		expect(attributes).not.toHaveProperty('aria-hidden');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(hasClass('avatar'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the avatar', () => {
		const { attributes } = avatarIn(renderElements({ id: 'ada', title: 'Ada Lovelace' }));

		expect(attributes).toMatchObject({ id: 'ada', title: 'Ada Lovelace' });
	});
});
