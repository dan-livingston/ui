import axe from 'axe-core';
import { expect } from 'vitest';

/** Runs axe over the whole page and expects no violations, listing each by rule and element. */
export async function expectNoViolations(): Promise<void> {
	const { violations } = await axe.run(document.body);
	expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) }))).toEqual(
		[]
	);
}
