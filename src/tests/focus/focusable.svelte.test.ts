import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { focusableElements, focusedIn, focusLeft, inTabOrder } from '#lib/focus/focusable.js';
import { addToBody, shadowTarget } from '../fixtures/add-to-body.js';
import { loseWindowFocus } from '../fixtures/focus.js';

const names = (elements: HTMLElement[]) =>
	elements.map((element) => element.dataset.name ?? element.localName);

describe('focusableElements', () => {
	it('lists every kind of element that can take focus, in document order', () => {
		const root = addToBody(`
			<div>
				<a href="#a">Link</a>
				<map name="m"><area href="#b" alt="Area"></map>
				<button type="button">Button</button>
				<input aria-label="Input">
				<select aria-label="Select"></select>
				<textarea aria-label="Textarea"></textarea>
				<iframe title="Frame"></iframe>
				<details><summary>Summary</summary></details>
				<audio controls></audio>
				<video controls></video>
				<span tabindex="-1">Tabindex</span>
				<div contenteditable="true">Editable</div>
			</div>
		`);

		expect(names(focusableElements(root))).toEqual([
			'a',
			'area',
			'button',
			'input',
			'select',
			'textarea',
			'iframe',
			'summary',
			'audio',
			'video',
			'span',
			'div'
		]);
	});

	it('leaves out what can’t take focus', () => {
		const root = addToBody(`
			<div>
				<a data-name="anchor without href">Anchor</a>
				<input type="hidden">
				<button type="button" disabled>Disabled</button>
				<fieldset disabled><input aria-label="In disabled fieldset"></fieldset>
				<div inert><button type="button">Inert</button></div>
				<audio></audio>
				<div contenteditable="false">Not editable</div>
				<span>Plain</span>
				<button type="button" data-name="kept">Kept</button>
			</div>
		`);

		expect(names(focusableElements(root))).toEqual(['kept']);
	});

	it('tells which focusable elements are in the tab order', () => {
		const root = addToBody(`
			<div>
				<button type="button">Plain</button>
				<button type="button" tabindex="-1">Kept out</button>
				<span tabindex="0">Added</span>
				<div contenteditable="true">Editable</div>
			</div>
		`);

		expect(focusableElements(root).map(inTabOrder)).toEqual([true, false, true, true]);
	});
});

describe('focusedIn', () => {
	it('finds the focused element inside the container', async () => {
		const root = addToBody('<div><button type="button">Inside</button></div>');
		const button = page.getByRole('button', { name: 'Inside' });

		await userEvent.click(button);

		expect(focusedIn(root)).toBe(button.element());
	});

	it('finds nothing when focus is outside the container', async () => {
		const root = addToBody('<div><button type="button">Inside</button></div>');
		addToBody('<button type="button">Outside</button>');

		await userEvent.click(page.getByRole('button', { name: 'Outside' }));

		expect(focusedIn(root)).toBeUndefined();
	});

	it('finds the focused element inside a shadow root', async () => {
		const { target } = shadowTarget();
		target.innerHTML = '<button type="button">Shadowed</button>';
		const button = page.getByRole('button', { name: 'Shadowed' });

		await userEvent.click(button);

		expect(focusedIn(target)).toBe(button.element());
	});
});

describe('focusLeft', () => {
	/** A container with a button inside and one after it, recording what `focusLeft` says on focusout. */
	function setup() {
		const root = addToBody('<div><button type="button">Inside</button></div>') as HTMLElement;
		addToBody('<button type="button">Outside</button>');
		const left: boolean[] = [];
		root.addEventListener('focusout', (event) => left.push(focusLeft(event, root)));
		return { root, left };
	}

	it('says focus left for an element outside the container', async () => {
		const { left } = setup();
		await userEvent.click(page.getByRole('button', { name: 'Inside' }));

		await userEvent.click(page.getByRole('button', { name: 'Outside' }));

		expect(left).toEqual([true]);
	});

	it('says focus stayed when it moves within the container', async () => {
		const { root, left } = setup();
		root.insertAdjacentHTML('beforeend', '<button type="button">Also inside</button>');
		await userEvent.click(page.getByRole('button', { name: 'Inside' }));

		await userEvent.click(page.getByRole('button', { name: 'Also inside', exact: true }));

		expect(left).toEqual([false]);
	});

	it('says focus left for the page when it leaves for nothing', async () => {
		const { left } = setup();
		await userEvent.click(page.getByRole('button', { name: 'Inside' }));

		(document.activeElement as HTMLElement).blur();

		expect(left).toEqual([true]);
	});

	it('says focus stayed when the window loses it, keeping it inside', async () => {
		const { left } = setup();
		const inside = page.getByRole('button', { name: 'Inside' });
		await userEvent.click(inside);

		await loseWindowFocus();

		expect(left).toEqual([false]);
	});
});
