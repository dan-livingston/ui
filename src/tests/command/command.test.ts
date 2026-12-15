import { describe, expect, it } from 'vitest';
import {
	labelOrKeywordContains,
	visibleSections,
	type CommandEntry
} from '#lib/command/command.js';
import { commands, startsWith } from '../fixtures/commands.js';
import { labelledItem } from '../fixtures/labelled-item.js';

const item = (label: string, keywords?: string[]) => ({ ...labelledItem(label), keywords });

const summary = (
	entries: readonly CommandEntry[],
	query: string,
	filter = labelOrKeywordContains
) =>
	visibleSections(entries, query, filter).map(({ key, group, items, start }) => ({
		key,
		group: group?.label,
		items: items.map(({ value }) => value),
		start
	}));

describe('labelOrKeywordContains', () => {
	it('matches case-insensitively anywhere in the label', () => {
		expect(labelOrKeywordContains(item('New file'), 'FIL')).toBe(true);
		expect(labelOrKeywordContains(item('New file'), 'copy')).toBe(false);
	});

	it('matches a keyword the label lacks', () => {
		expect(labelOrKeywordContains(item('Open file', ['Browse']), 'brow')).toBe(true);
		expect(labelOrKeywordContains(item('Open file', ['browse']), 'search')).toBe(false);
	});
});

describe('visibleSections', () => {
	it('keeps every entry for an empty query, numbering items across sections', () => {
		expect(summary(commands, '')).toEqual([
			{ key: 0, group: undefined, items: ['new-file', 'open-file'], start: 0 },
			{ key: 2, group: 'Edit', items: ['copy', 'cut', 'paste'], start: 2 },
			{ key: 3, group: 'View', items: ['zoom-in', 'zoom-out'], start: 5 }
		]);
	});

	it('leaves out groups with no match and the items that miss', () => {
		expect(summary(commands, 'zoom o')).toEqual([
			{ key: 3, group: 'View', items: ['zoom-out'], start: 0 }
		]);
	});

	it('starts a new loose section after a group, keyed by its first entry', () => {
		const entries: CommandEntry[] = [
			item('Cancel'),
			{ type: 'group', label: 'Edit', items: [item('Copy')] },
			item('Close'),
			item('Clear')
		];

		expect(summary(entries, 'c')).toEqual([
			{ key: 0, group: undefined, items: ['cancel'], start: 0 },
			{ key: 1, group: 'Edit', items: ['copy'], start: 1 },
			{ key: 2, group: undefined, items: ['close', 'clear'], start: 2 }
		]);
	});

	it('keys a loose section by its first matching entry', () => {
		expect(summary([item('Copy'), item('Close')], 'clo')).toEqual([
			{ key: 1, group: undefined, items: ['close'], start: 0 }
		]);
	});

	it('passes each item and the query to the filter', () => {
		expect(summary(commands, 'Co', startsWith)).toEqual([
			{ key: 2, group: 'Edit', items: ['copy'], start: 0 }
		]);
	});

	it('returns no sections when nothing matches', () => {
		expect(summary(commands, 'xyz')).toEqual([]);
	});
});
