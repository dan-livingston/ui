import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import IssueTrackerFixture from '../../fixtures/IssueTrackerFixture.svelte';
import { has, one, serverElements } from '../../fixtures/server-html.js';

describe('the issue tracker on the server', () => {
	// The server can't know the platform, so the prerendered page shows the spelling most users see.
	it('shows Ctrl in the Commands button’s shortcut', () => {
		const { body } = render(IssueTrackerFixture, { props: {} });
		const commands = one(serverElements(body), has('aria-keyshortcuts', 'Control+K Meta+K'));

		expect(commands.text.trim()).toBe('Commands Ctrl K');
	});
});
