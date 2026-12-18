import type { ToastItem } from '#lib';

/** Toasts for Toast's tests, with ids unique among them. */
export const saved: ToastItem = { id: 'saved', message: 'Draft saved.' };
export const sent: ToastItem = { id: 'sent', message: 'Message sent.' };
export const archived: ToastItem = { id: 'archived', message: 'Conversation archived.' };

/** One toast in each tone, in a fixed order. */
export const toned: ToastItem[] = [
	{ id: 'neutral', message: 'Draft saved.', variant: 'neutral' },
	{ id: 'success', message: 'Payment received.', variant: 'success' },
	{ id: 'warning', message: 'Storage almost full.', variant: 'warning' },
	{ id: 'danger', message: 'Upload failed.', variant: 'danger' }
];
