import { describe, expect, it } from 'vitest';
import { focusableElements, inTabOrder } from '#lib/focus/focusable.js';
import { addToBody } from '../fixtures/add-to-body.js';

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
