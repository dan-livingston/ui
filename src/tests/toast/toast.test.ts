import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToastItem } from '#lib';
import { countdown, toastTimers } from '#lib/toast/toast.js';
import { fakeTimers } from '../fixtures/timers.js';
import { saved, sent } from '../fixtures/toasts.js';

describe('countdown', () => {
	beforeEach(() => {
		fakeTimers();
	});

	it('runs out after its time', () => {
		const ondone = vi.fn();
		countdown(1000, ondone);

		vi.advanceTimersByTime(999);
		expect(ondone).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);
		expect(ondone).toHaveBeenCalledExactlyOnceWith();
	});

	it('stops counting while paused and carries on from where it was', () => {
		const ondone = vi.fn();
		const timer = countdown(1000, ondone);

		vi.advanceTimersByTime(600);
		timer.pause();
		vi.advanceTimersByTime(5000);
		expect(ondone).not.toHaveBeenCalled();

		timer.resume();
		vi.advanceTimersByTime(399);
		expect(ondone).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(ondone).toHaveBeenCalledExactlyOnceWith();
	});

	it('starts paused when asked', () => {
		const ondone = vi.fn();
		const timer = countdown(1000, ondone, true);

		vi.advanceTimersByTime(5000);
		expect(ondone).not.toHaveBeenCalled();

		timer.resume();
		vi.advanceTimersByTime(1000);
		expect(ondone).toHaveBeenCalledExactlyOnceWith();
	});

	it('ignores a repeated pause or resume', () => {
		const ondone = vi.fn();
		const timer = countdown(1000, ondone);

		vi.advanceTimersByTime(400);
		timer.pause();
		vi.advanceTimersByTime(100);
		timer.pause();
		timer.resume();
		vi.advanceTimersByTime(100);
		timer.resume();
		vi.advanceTimersByTime(499);
		expect(ondone).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);
		expect(ondone).toHaveBeenCalledExactlyOnceWith();
		vi.advanceTimersByTime(5000);
		expect(ondone).toHaveBeenCalledExactlyOnceWith();
	});

	it('never runs out when its time is infinite', () => {
		const ondone = vi.fn();
		const timer = countdown(Infinity, ondone);

		timer.pause();
		timer.resume();
		vi.advanceTimersByTime(1e9);

		expect(ondone).not.toHaveBeenCalled();
		expect(vi.getTimerCount()).toBe(0);
	});

	it('never runs out once cancelled, even when resumed', () => {
		const ondone = vi.fn();
		const timer = countdown(1000, ondone);

		vi.advanceTimersByTime(500);
		timer.cancel();
		timer.resume();
		vi.advanceTimersByTime(5000);

		expect(ondone).not.toHaveBeenCalled();
	});

	it('runs out only once, even when resumed after', () => {
		const ondone = vi.fn();
		const timer = countdown(1000, ondone);

		vi.advanceTimersByTime(1000);
		timer.pause();
		timer.resume();
		vi.advanceTimersByTime(5000);

		expect(ondone).toHaveBeenCalledExactlyOnceWith();
	});
});

describe('toastTimers', () => {
	beforeEach(() => {
		fakeTimers();
	});

	it('times each toast by the duration given, or its own', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);

		timers.sync([saved, { ...sent, duration: 500 }], 1000);

		vi.advanceTimersByTime(500);
		expect(ondone).toHaveBeenCalledExactlyOnceWith({ ...sent, duration: 500 });
		vi.advanceTimersByTime(500);
		expect(ondone.mock.calls).toEqual([[{ ...sent, duration: 500 }], [saved]]);
	});

	it('keeps timing a toast it already times, from when it first saw it', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved], 1000);

		vi.advanceTimersByTime(600);
		timers.sync([saved, sent], 1000);
		vi.advanceTimersByTime(400);

		expect(ondone).toHaveBeenCalledExactlyOnceWith(saved);
		vi.advanceTimersByTime(600);
		expect(ondone.mock.calls).toEqual([[saved], [sent]]);
	});

	it('stops timing a toast gone from the toasts', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved, sent], 1000);

		timers.sync([sent], 1000);
		vi.advanceTimersByTime(1000);

		expect(ondone).toHaveBeenCalledExactlyOnceWith(sent);
	});

	it('times a toast again from the start when it comes back after going', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved], 1000);
		vi.advanceTimersByTime(800);
		timers.sync([], 1000);

		timers.sync([saved], 1000);
		vi.advanceTimersByTime(800);
		expect(ondone).not.toHaveBeenCalled();

		vi.advanceTimersByTime(200);
		expect(ondone).toHaveBeenCalledExactlyOnceWith(saved);
	});

	it('times a toast again from the start, by its own duration, when its id shows another message', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		const saving: ToastItem = { id: 'save', message: 'Saving…', duration: Infinity };
		const done: ToastItem = { id: 'save', message: 'Saved.', duration: 500 };
		timers.sync([saving, sent], 1000);
		vi.advanceTimersByTime(600);

		timers.sync([done, sent], 1000);
		vi.advanceTimersByTime(400);
		expect(ondone).toHaveBeenCalledExactlyOnceWith(sent);

		vi.advanceTimersByTime(99);
		expect(ondone).toHaveBeenCalledExactlyOnceWith(sent);
		vi.advanceTimersByTime(1);
		expect(ondone.mock.calls).toEqual([[sent], [done]]);
	});

	it('keeps timing a toast when an equal item takes its place', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved], 1000);
		vi.advanceTimersByTime(600);

		timers.sync([{ ...saved }], 1000);
		vi.advanceTimersByTime(400);

		expect(ondone).toHaveBeenCalledExactlyOnceWith(saved);
	});

	it('times a toast again when its item changes in place', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		const draft: ToastItem = { ...saved };
		timers.sync([draft], 1000);
		vi.advanceTimersByTime(600);

		draft.variant = 'success';
		timers.sync([draft], 1000);
		vi.advanceTimersByTime(400);
		expect(ondone).not.toHaveBeenCalled();

		vi.advanceTimersByTime(600);
		expect(ondone).toHaveBeenCalledExactlyOnceWith(draft);
	});

	it('times a toast again by its new duration when only that changes', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([{ ...saved, duration: Infinity }], 1000);
		vi.advanceTimersByTime(600);

		timers.sync([{ ...saved, duration: 500 }], 1000);
		vi.advanceTimersByTime(499);
		expect(ondone).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);
		expect(ondone).toHaveBeenCalledExactlyOnceWith({ ...saved, duration: 500 });
	});

	it('starts a replacement paused while every toast is paused', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved], 1000);
		timers.setPaused(true);

		timers.sync([{ ...saved, message: 'Draft saved again.' }], 1000);
		vi.advanceTimersByTime(5000);
		expect(ondone).not.toHaveBeenCalled();

		timers.setPaused(false);
		vi.advanceTimersByTime(1000);
		expect(ondone).toHaveBeenCalledExactlyOnceWith({ ...saved, message: 'Draft saved again.' });
	});

	it('pauses every toast, including ones added while paused, until resumed', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved], 1000);
		vi.advanceTimersByTime(600);

		timers.setPaused(true);
		timers.sync([saved, sent], 1000);
		vi.advanceTimersByTime(5000);
		expect(ondone).not.toHaveBeenCalled();

		timers.setPaused(false);
		vi.advanceTimersByTime(400);
		expect(ondone).toHaveBeenCalledExactlyOnceWith(saved);
		vi.advanceTimersByTime(600);
		expect(ondone.mock.calls).toEqual([[saved], [sent]]);
	});

	it('times nothing once cancelled', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);
		timers.sync([saved, sent], 1000);

		timers.cancel();
		timers.setPaused(false);
		vi.advanceTimersByTime(5000);

		expect(ondone).not.toHaveBeenCalled();
	});
});
