import { describe, expect, it } from 'vitest';
import { joinStyles, mergeTrigger } from '#lib/tooltip/tooltip.js';

const base = { 'data-ui-popup-anchor': '', style: '--popup-anchor-name: --a' };

describe('mergeTrigger', () => {
	it('keeps the tooltip attributes when given nothing of the trigger’s own', () => {
		expect(mergeTrigger({ ...base, 'aria-describedby': 'tip' })).toEqual({
			...base,
			'aria-describedby': 'tip'
		});
	});

	it('appends the trigger’s own description IDs after the tooltip', () => {
		const merged = mergeTrigger(
			{ ...base, 'aria-describedby': 'tip' },
			{ 'aria-describedby': 'hint' }
		);

		expect(merged['aria-describedby']).toBe('tip hint');
	});

	it('uses the trigger’s own description alone when there is no tooltip', () => {
		expect(mergeTrigger(base, { 'aria-describedby': 'hint' })['aria-describedby']).toBe('hint');
		expect(mergeTrigger(base)['aria-describedby']).toBeUndefined();
	});

	it('appends the trigger’s own style after the anchor', () => {
		expect(mergeTrigger(base, { style: 'margin: 0' }).style).toBe(
			'--popup-anchor-name: --a; margin: 0'
		);
	});

	it('keeps the attachment', () => {
		const key = Symbol('attach');
		const attach = () => {};

		expect(mergeTrigger({ ...base, [key]: attach }, { style: 'margin: 0' })[key]).toBe(attach);
	});
});

describe('joinStyles', () => {
	it('joins styles in order, skipping empty ones', () => {
		expect(joinStyles('a: 1', undefined, '', 'b: 2')).toBe('a: 1; b: 2');
	});
});
