import type { ToastItem } from '#lib';

/** Toasts for Toast's tests, with ids unique among them. */
export const saved: ToastItem = { id: 'saved', message: 'Draft saved.' };
export const sent: ToastItem = { id: 'sent', message: 'Message sent.' };
export const archived: ToastItem = { id: 'archived', message: 'Conversation archived.' };
