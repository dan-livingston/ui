import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CodeBlockFixture from '../fixtures/CodeBlockFixture.svelte';
import { elementIds, has, hasClass, isTag, one, serverElements } from '../fixtures/server-html.js';
import { copyable } from '../fixtures/code-block.js';

type FixtureProps = ComponentProps<typeof CodeBlockFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(CodeBlockFixture, { props }).body);

describe('CodeBlock on the server', () => {
	it('renders the code as text in a pre holding a code, with no copy button unless labelled', () => {
		const elements = renderElements({ code: '<b>a</b>' });

		expect(one(elements, isTag('pre')).text).toBe('<b>a</b>');
		expect(one(elements, isTag('code')).text).toBe('<b>a</b>');
		expect(elements.filter(isTag('b'))).toEqual([]);
		expect(elements.filter(isTag('button'))).toEqual([]);
		expect(elements.filter(has('role', 'status'))).toEqual([]);
	});

	it('renders a named copy button and an empty status region', () => {
		const elements = renderElements(copyable);

		expect(one(elements, isTag('button')).attributes).toMatchObject({
			type: 'button',
			'aria-label': 'Copy code'
		});
		expect(one(elements, has('role', 'status')).text.trim()).toBe('');
	});

	it('renders the title before the code', () => {
		const elements = renderElements({ title: 'Install' });
		const title = one(elements, hasClass('title'));

		expect(title.text).toBe('Install');
		expect(elements.indexOf(title)).toBeLessThan(elements.findIndex(isTag('pre')));
	});

	it('renders children in place of the plain code', () => {
		const elements = renderElements({ highlighted: true });

		expect(one(elements, isTag('pre')).attributes).toMatchObject({ class: 'highlighted' });
		expect(one(elements, hasClass('command')).text).toBe('pnpm');
	});

	it('gives two instances distinct ids', () => {
		const elements = renderElements({ ...copyable, title: 'Install', copies: 2 });

		const ids = elementIds(elements);

		expect(elements.filter(hasClass('code-block'))).toHaveLength(2);
		expect(ids).toHaveLength(2);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the root', () => {
		const root = one(
			renderElements({ id: 'install', 'data-language': 'sh' } as Partial<FixtureProps>),
			hasClass('code-block')
		);

		expect(root.attributes).toMatchObject({ id: 'install', 'data-language': 'sh' });
	});
});
