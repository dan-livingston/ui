import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import CodeBlockFixture from '../fixtures/CodeBlockFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { copyable } from '../fixtures/code-block.js';

type FixtureProps = ComponentProps<typeof CodeBlockFixture>;

const fixturePath = new URL('../fixtures/CodeBlockFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(CodeBlockFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	plain: { code: '<b>a</b>' },
	'with a copy button': copyable,
	'with a title': { ...copyable, title: 'Install' },
	highlighted: { highlighted: true },
	'with other attributes': { id: 'install', 'data-language': 'sh' } as FixtureProps,
	'as two instances': { ...copyable, title: 'Install', copies: 2 }
};

describe('CodeBlock hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(hydrated.form.querySelectorAll('pre')).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('copies after hydrating', async () => {
		const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		await hydrateFixture(copyable);

		await userEvent.click(page.getByRole('button', { name: 'Copy code' }));

		expect(writeText).toHaveBeenCalledExactlyOnceWith('pnpm add ui');
		await expect.element(page.getByRole('status')).toHaveTextContent('Copied');
	});
});
