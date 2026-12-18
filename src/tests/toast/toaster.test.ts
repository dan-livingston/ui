import { describe, expect, it } from 'vitest';
import { createToaster } from '#lib';

describe('createToaster', () => {
	it('starts with no toasts', () => {
		expect(createToaster().toasts).toEqual([]);
	});

	it('shows a neutral toast under a generated id, returning the id', () => {
		const toaster = createToaster();

		const id = toaster.show('Draft saved.');

		expect(id).toBe('ui-toast-1');
		expect(toaster.toasts).toStrictEqual([{ id: 'ui-toast-1', message: 'Draft saved.' }]);
	});

	it('adds each toast after the ones shown, counting ids per toaster', () => {
		const toaster = createToaster();
		const other = createToaster();
		toaster.show('Draft saved.');
		other.show('Message sent.');

		toaster.show('Message sent.');

		expect(toaster.toasts.map((toast) => toast.id)).toEqual(['ui-toast-1', 'ui-toast-2']);
		expect(other.toasts.map((toast) => toast.id)).toEqual(['ui-toast-1']);
	});

	it('passes the variant, id and duration given to the toast', () => {
		const toaster = createToaster();

		const id = toaster.show('Upload failed.', {
			variant: 'danger',
			id: 'upload',
			duration: Infinity
		});

		expect(id).toBe('upload');
		expect(toaster.toasts).toStrictEqual([
			{ id: 'upload', message: 'Upload failed.', variant: 'danger', duration: Infinity }
		]);
	});

	it.each(['success', 'warning', 'danger'] as const)(
		'shows a %s toast from its own method, with the same options',
		(variant) => {
			const toaster = createToaster();

			const id = toaster[variant]('Done.', { id: 'done', duration: 200 });

			expect(id).toBe('done');
			expect(toaster.toasts).toStrictEqual([
				{ id: 'done', message: 'Done.', variant, duration: 200 }
			]);
		}
	);

	it('keeps a tone method’s variant over one slipped into its options', () => {
		const toaster = createToaster();

		toaster.success('Saved.', { variant: 'danger' } as object);

		expect(toaster.toasts[0].variant).toBe('success');
	});

	it('replaces the toast shown under a given id in place', () => {
		const toaster = createToaster();
		toaster.show('Draft saved.');
		const saving = toaster.show('Saving…', { id: 'save', duration: Infinity });
		toaster.show('Message sent.');

		const id = toaster.success('Saved.', { id: saving });

		expect(id).toBe('save');
		expect(toaster.toasts.map((toast) => toast.message)).toEqual([
			'Draft saved.',
			'Saved.',
			'Message sent.'
		]);
		expect(toaster.toasts[1]).toStrictEqual({ id: 'save', message: 'Saved.', variant: 'success' });
	});

	it('dismisses the toast with an id, leaving the rest', () => {
		const toaster = createToaster();
		const first = toaster.show('Draft saved.');
		toaster.show('Message sent.');

		toaster.dismiss(first);
		toaster.dismiss('gone');

		expect(toaster.toasts.map((toast) => toast.message)).toEqual(['Message sent.']);
	});

	it('clears every toast, and keeps counting ids after', () => {
		const toaster = createToaster();
		toaster.show('Draft saved.');
		toaster.show('Message sent.');

		toaster.clear();

		expect(toaster.toasts).toEqual([]);
		expect(toaster.show('Conversation archived.')).toBe('ui-toast-3');
	});

	it('takes the toasts Toast writes back, as bind:toasts does, and shows new ones after them', () => {
		const toaster = createToaster();
		toaster.show('Draft saved.');

		toaster.toasts = [{ id: 'sent', message: 'Message sent.' }];
		const id = toaster.show('Conversation archived.');

		expect(id).toBe('ui-toast-2');
		expect(toaster.toasts).toStrictEqual([
			{ id: 'sent', message: 'Message sent.' },
			{ id: 'ui-toast-2', message: 'Conversation archived.' }
		]);
	});
});
