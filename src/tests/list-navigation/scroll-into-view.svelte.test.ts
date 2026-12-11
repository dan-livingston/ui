import { describe, expect, it } from 'vitest';
import { scrollIntoViewWhen } from '#lib/list-navigation/scroll-into-view.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { expectScrolledIntoView } from '../fixtures/rect.js';

const list = () =>
	addToBody(
		`<ul style="height: 4rem; overflow: auto; margin: 0; padding: 0">${'<li style="height: 2rem">Item</li>'.repeat(10)}</ul>`
	);

describe('scrollIntoViewWhen', () => {
	it('scrolls an active item into view within its list', () => {
		const items = list();

		void scrollIntoViewWhen(true)(items.children[6] as HTMLElement);

		expect(items.scrollTop).toBeGreaterThan(0);
		expectScrolledIntoView(items.children[6], items);
	});

	it('leaves the list alone for an inactive item', () => {
		const items = list();

		void scrollIntoViewWhen(false)(items.children[6] as HTMLElement);

		expect(items.scrollTop).toBe(0);
	});
});
