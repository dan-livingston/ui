import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import ProgressBarFixture from '../fixtures/ProgressBarFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ProgressBarFixture>;

const fixturePath = new URL('../fixtures/ProgressBarFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(ProgressBarFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with a value': { value: 40, 'aria-label': 'Upload' },
	'without a value': { 'aria-label': 'Upload' },
	'with a value that is not a number': { value: NaN, 'aria-label': 'Upload' },
	'with a custom range and a clamped value': {
		value: 50,
		min: 10,
		max: 30,
		'aria-label': 'Upload'
	},
	'with bounds that are not numbers': { value: 40, min: NaN, max: NaN, 'aria-label': 'Upload' },
	'with a max below min': { value: 5, min: 10, max: 0, 'aria-label': 'Upload' },
	'with a label': { value: 40, label: 'Uploading' },
	'with value text only': { value: 3, max: 8, valueText: '3 of 8 files', 'aria-label': 'Upload' },
	'with a label and value text': { label: 'Uploading', valueText: 'Preparing…' },
	'with a consumer aria-labelledby': { label: 'Uploading', 'aria-labelledby': 'file' },
	'with a consumer id': { label: 'Uploading', id: 'upload' },
	'with other attributes': { 'aria-label': 'Upload', 'data-test': 'upload' },
	'as two instances': { value: 40, label: 'Uploading', copies: 2 }
};

describe('ProgressBar hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('progressbar').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('follows a value that arrives after hydrating', async () => {
		const props = $state<FixtureProps>({ label: 'Uploading' });
		await hydrateFixture(props);
		const bar = page.getByRole('progressbar', { name: 'Uploading' });

		props.value = 70;

		await expect.element(bar).toHaveAttribute('aria-valuenow', '70');
	});
});
