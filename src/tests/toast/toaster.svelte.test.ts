import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { createToaster, type Toaster } from '#lib';
import { recordEffect } from '../fixtures/effects.svelte.js';

/** The messages of `toaster`'s toasts each time an effect reading them runs. */
const messagesSeen = (toaster: Toaster) =>
	recordEffect(() => toaster.toasts.map((toast) => toast.message));

describe('createToaster in the browser', () => {
	it('updates what reads its toasts as it shows, replaces, dismisses and clears them', () => {
		const toaster = createToaster();
		const seen = messagesSeen(toaster);

		const id = toaster.show('Saving…');
		flushSync();
		toaster.success('Saved.', { id });
		flushSync();
		toaster.show('Message sent.');
		flushSync();
		toaster.dismiss(id);
		flushSync();
		toaster.clear();
		flushSync();

		expect(seen).toEqual([
			[],
			['Saving…'],
			['Saved.'],
			['Saved.', 'Message sent.'],
			['Message sent.'],
			[]
		]);
	});

	it('updates what reads its toasts when they are set, as bind:toasts does', () => {
		const toaster = createToaster();
		const seen = messagesSeen(toaster);

		toaster.toasts = [{ id: 'saved', message: 'Draft saved.' }];
		flushSync();

		expect(seen).toEqual([[], ['Draft saved.']]);
	});
});
