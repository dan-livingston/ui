import { describe, expect, it } from 'vitest';
import { nextMove } from '#lib/wizard/wizard.js';

const invalidAt =
	(...indices: number[]) =>
	(index: number) =>
		indices.includes(index);

describe('nextMove', () => {
	it('moves to the next step when the current one is valid', () => {
		expect(nextMove(0, 3, invalidAt())).toEqual({ kind: 'go', index: 1 });
	});

	it('checks only the current step before the last', () => {
		expect(nextMove(1, 3, invalidAt(0))).toEqual({ kind: 'go', index: 2 });
	});

	it('reports the current step when it is invalid', () => {
		expect(nextMove(1, 3, invalidAt(1))).toEqual({ kind: 'report', index: 1 });
	});

	it('submits from the last step when every step is valid', () => {
		expect(nextMove(2, 3, invalidAt())).toEqual({ kind: 'submit' });
	});

	it('reports the first invalid step from the last', () => {
		expect(nextMove(2, 3, invalidAt(1, 0, 2))).toEqual({ kind: 'report', index: 0 });
	});

	it('submits from a single step that is valid', () => {
		expect(nextMove(0, 1, invalidAt())).toEqual({ kind: 'submit' });
	});
});
