import { describe, expect, it, vi } from 'vitest';
import { composed, type ElementEvent } from '#lib/events/composed.js';

type TestEvent = ElementEvent<Event, EventTarget>;

const cancelable = () => new Event('click', { cancelable: true }) as TestEvent;

describe('composed', () => {
	it("runs the consumer's handler before its own", () => {
		const consumer = vi.fn();
		const own = vi.fn();
		const event = cancelable();

		composed(consumer, own)(event);

		expect(consumer).toHaveBeenCalledExactlyOnceWith(event);
		expect(own).toHaveBeenCalledExactlyOnceWith(event);
		expect(consumer.mock.invocationCallOrder[0]).toBeLessThan(own.mock.invocationCallOrder[0]);
	});

	it('skips its own handler when the consumer prevents the default', () => {
		const own = vi.fn();

		composed((event: TestEvent) => event.preventDefault(), own)(cancelable());

		expect(own).not.toHaveBeenCalled();
	});

	it('runs its own handler without a consumer', () => {
		const own = vi.fn();
		const event = cancelable();

		composed(undefined, own)(event);

		expect(own).toHaveBeenCalledExactlyOnceWith(event);
	});
});
