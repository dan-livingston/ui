import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import TreeViewFixture from '../fixtures/TreeViewFixture.svelte';
import { files } from '../fixtures/files.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof TreeViewFixture>;

const fixturePath = new URL('../fixtures/TreeViewFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Files', nodes: files };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(TreeViewFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'collapsed with nothing selected': {},
	'with expanded parents, one of them empty': { expanded: ['documents', 'reports', 'photos'] },
	'with a disabled node selected': { value: 'music' },
	'with a selected value': { value: 'q2', expanded: ['documents', 'reports'] },
	'with a selected node hidden in a collapsed parent': { value: 'q2', expanded: ['documents'] },
	'named by a visible label': { label: undefined, 'aria-labelledby': 'files-heading' },
	'with a node snippet': { withNode: true },
	'with other attributes': { id: 'file-tree', 'data-test': 'files', class: 'wide' },
	'as two instances': { copies: 2, expanded: ['documents'] }
};

describe('TreeView hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('tree').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('expands and selects nodes after hydrating', async () => {
		await hydrateFixture();

		await userEvent.click(page.getByRole('treeitem', { name: 'Documents' }));
		await userEvent.keyboard('{ArrowDown}');

		await expect
			.element(page.getByRole('treeitem', { name: 'Documents' }))
			.toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByRole('treeitem', { name: 'Reports' })).toHaveFocus();
		await expect
			.element(page.getByRole('treeitem', { name: 'Reports' }))
			.toHaveAttribute('aria-selected', 'true');
	});
});
