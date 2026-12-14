import { describe, expect, it } from 'vitest';
import { libraryCss, walkCss } from '../fixtures/css.js';

describe('PasswordField styles', () => {
	// No browser the tests run in draws Edge's reveal button, so the shipped stylesheet is read instead.
	it('hides Edge’s own reveal button while the show button is there, so only one shows', () => {
		const hidden: string[] = [];
		walkCss(libraryCss('src/lib/password-field/PasswordField.svelte'), (node, { selectors }) => {
			if (node.type !== 'Declaration' || node.property !== 'display' || node.value !== 'none')
				return;
			hidden.push(...selectors.filter((selector) => selector.endsWith('::-ms-reveal')));
		});

		expect(hidden).toHaveLength(1);
		expect(hidden[0]).toMatch(
			/^:is\(:where\(\.toggleable[^)]*\) :where\(input[^)]*\)\)::-ms-reveal$/
		);
	});
});
