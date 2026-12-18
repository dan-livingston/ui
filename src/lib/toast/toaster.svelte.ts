import type { ToastItem, ToastVariant } from './toast.js';

const generatedIdPrefix = 'ui-toast-';

export interface ToastOptions {
	variant?: ToastVariant;
	/**
	 * Replaces the toast shown with this id in place, or shows a new one under it. Leave it out for
	 * a generated id. Must not start with `ui-toast-`, which generated ids take.
	 */
	id?: string;
	/** Milliseconds this toast stays, in place of Toast's `duration`. */
	duration?: number;
}

/** Toasts that any part of an app can show, through a Toast bound to `toasts`. */
export interface Toaster {
	/** The toasts shown, oldest first. Bind Toast's `toasts` to it. */
	toasts: ToastItem[];
	/** Shows a toast, or replaces the one with the same `id`, returning its id. */
	show(message: string, options?: ToastOptions): string;
	success(message: string, options?: Omit<ToastOptions, 'variant'>): string;
	warning(message: string, options?: Omit<ToastOptions, 'variant'>): string;
	danger(message: string, options?: Omit<ToastOptions, 'variant'>): string;
	/** Removes the toast with this id, without calling Toast's `ondismiss`. */
	dismiss(id: string): void;
	/** Removes every toast, without calling Toast's `ondismiss`. */
	clear(): void;
}

/**
 * Creates a {@link Toaster}. Create one in a module of your app and import it wherever a toast is
 * shown, plain `.ts` files included; the library keeps no toaster of its own, since a module's
 * state on the server is shared across requests.
 */
export function createToaster(): Toaster {
	let toasts: ToastItem[] = $state([]);
	// Counted per toaster: `crypto.randomUUID()` needs a secure context.
	let generated = 0;

	function show(message: string, { variant, id, duration }: ToastOptions = {}): string {
		const item: ToastItem = { id: id ?? `${generatedIdPrefix}${++generated}`, message };
		if (variant !== undefined) item.variant = variant;
		if (duration !== undefined) item.duration = duration;
		// In place, so a replaced toast keeps its position and Toast's keyed list updates its text,
		// which the live region announces, and times it again from the start.
		const index = toasts.findIndex((shown) => shown.id === item.id);
		toasts = index === -1 ? [...toasts, item] : toasts.with(index, item);
		return item.id;
	}

	const tone =
		(variant: ToastVariant) =>
		(message: string, options: Omit<ToastOptions, 'variant'> = {}) =>
			show(message, { ...options, variant });

	return {
		get toasts() {
			return toasts;
		},
		set toasts(next) {
			toasts = next;
		},
		show,
		success: tone('success'),
		warning: tone('warning'),
		danger: tone('danger'),
		dismiss(id) {
			toasts = toasts.filter((toast) => toast.id !== id);
		},
		clear() {
			toasts = [];
		}
	};
}
