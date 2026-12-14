import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import TimeFieldFixture from '../fixtures/TimeFieldFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof TimeFieldFixture>;

const fixturePath = new URL('../fixtures/TimeFieldFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(TimeFieldFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value within bounds': { value: '14:30', min: '09:00', max: '17:00' },
	'with a value outside its bounds': { value: '20:00', min: '09:00', max: '17:00' },
	'with a value in another form': { value: '2:30 PM', name: 'start' },
	'with a step': { min: '09:00', max: '17:50', step: 15 },
	'on a 24-hour clock, before ten': { value: '09:15', locale: 'de' },
	'with a day period first': { value: '14:30', locale: 'ko' },
	'with digits of its own': { value: '14:30', locale: 'ar-EG' },
	'in a form': { value: '14:30', name: 'start', form: 'booking' },
	'named, while empty': { name: 'start' },
	disabled: { value: '14:30', disabled: true, name: 'start' },
	'read-only': { value: '14:30', readonly: true },
	required: { required: true },
	'with a description and error': {
		description: 'Doors open at nine.',
		error: 'Choose a time.',
		'aria-describedby': 'hours'
	},
	'with a consumer id': { id: 'start' },
	'as two instances': { copies: 2 }
};

describe('TimeField hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('spinbutton').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('steps with the keyboard and takes typed times after hydrating', async () => {
		const { form } = await hydrateFixture({ value: '14:30', name: 'start' });
		const start = page.getByRole('spinbutton', { name: 'Start' });

		await focusByTab(start);
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(start).toHaveValue('2:31 PM');
		await start.fill('9:15 am');
		await userEvent.tab();

		await expect.element(start).toHaveValue('9:15 AM');
		expect(formEntries(form)).toEqual([['start', '09:15']]);
	});
});
