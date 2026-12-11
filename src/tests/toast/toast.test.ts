import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { countdown, toastTimers } from '#lib/toast/toast.js';
import { saved, sent } from '../fixtures/toasts.js';

describe('countdown', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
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
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('times each toast by the duration given, or its own', () => {
		const ondone = vi.fn();
		const timers = toastTimers(ondone);

		timers.sync([saved, { ...sent, duration: 500 }], 1000);

		vi.advanceTimersByTime(500);
		expect(ondone).toHaveBeenCalledExactlyOnceWith({ ...sent, duration: 500 });
		vi.advanceTimersByTime(500);
		expect(ondone).toHaveBeenLastCalledWith(saved);
		expect(ondone).toHaveBeenCalledTimes(2);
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
		expect(ondone).toHaveBeenLastCalledWith(sent);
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
		expect(ondone).toHaveBeenLastCalledWith(sent);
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
