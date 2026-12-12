import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

export interface ToastItem {
	/** Must be unique among the toasts shown at once. */
	id: string;
	message: string;
	/** Milliseconds this toast stays, in place of Toast's `duration`. */
	duration?: number;
}

/**
 * Attributes Toast sets on its region itself; consumers can't override them. The region lives in
 * the top layer as a manual popover, which Toast shows when it mounts.
 */
type OwnedToastAttribute = 'role' | 'popover' | 'aria-label' | 'children' | `bind:${string}`;

interface ToastOwnProps {
	/** The accessible name of the region holding the toasts, such as "Notifications". */
	label: string;
	/** The toasts shown, oldest first. Add one to show it. */
	toasts?: ToastItem[];
	/**
	 * Milliseconds a toast stays before it dismisses itself. The time runs only while the pointer
	 * and focus are outside the region and the page is visible. `Infinity` keeps toasts until
	 * they're dismissed.
	 */
	duration?: number;
	/**
	 * The accessible name of each toast's dismiss button, such as "Dismiss". Every toast has one, so
	 * a pointer can always dismiss it.
	 */
	dismissLabel: string;
	/** Renders a toast's content in place of its message. Call `dismiss` to dismiss the toast. */
	toast?: Snippet<[ToastItem, () => void]>;
	/**
	 * Called once a toast is dismissed, by its button, Escape, `dismiss` or running out of time, and
	 * removed from `toasts`.
	 */
	ondismiss?: (toast: ToastItem) => void;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the region. */
export interface ToastProps
	extends
		ToastOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedToastAttribute | keyof ToastOwnProps> {}

export interface Countdown {
	pause(): void;
	resume(): void;
	cancel(): void;
}

/**
 * Calls `ondone` once `ms` milliseconds have run, counting only while it isn't paused. It starts
 * running unless `paused`. An infinite `ms` never runs out.
 */
export function countdown(ms: number, ondone: () => void, paused = false): Countdown {
	let remaining = ms;
	let startedAt: number | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let cancelled = false;

	function resume() {
		if (cancelled || startedAt !== undefined || !Number.isFinite(remaining)) return;
		startedAt = Date.now();
		timer = setTimeout(() => {
			cancelled = true;
			ondone();
		}, remaining);
	}

	function pause() {
		if (startedAt === undefined) return;
		clearTimeout(timer);
		remaining -= Date.now() - startedAt;
		startedAt = undefined;
	}

	if (!paused) resume();

	return {
		pause,
		resume,
		cancel() {
			clearTimeout(timer);
			cancelled = true;
		}
	};
}

export interface ToastTimers {
	/** Starts timing the toasts in `toasts` it isn't timing yet, and stops timing the ones gone from it. */
	sync(toasts: ToastItem[], duration: number): void;
	/** Pauses or resumes every toast's time, including toasts that `sync` adds later. */
	setPaused(paused: boolean): void;
	cancel(): void;
}

/** Times each toast by its own `duration` or the one given, calling `ondone` with each that runs out. */
export function toastTimers(ondone: (toast: ToastItem) => void): ToastTimers {
	const timers = new Map<string, Countdown>();
	let paused = false;

	return {
		sync(toasts, duration) {
			const shown = new Set(toasts.map((toast) => toast.id));
			for (const [id, timer] of timers) {
				if (shown.has(id)) continue;
				timer.cancel();
				timers.delete(id);
			}
			for (const toast of toasts) {
				if (timers.has(toast.id)) continue;
				timers.set(
					toast.id,
					countdown(toast.duration ?? duration, () => ondone(toast), paused)
				);
			}
		},
		setPaused(value) {
			paused = value;
			for (const timer of timers.values()) {
				if (paused) timer.pause();
				else timer.resume();
			}
		},
		cancel() {
			for (const timer of timers.values()) timer.cancel();
			timers.clear();
		}
	};
}
