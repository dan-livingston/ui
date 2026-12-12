import { describe, expect, it, vi } from 'vitest';
import { innerBox, isDragging, startDrag } from '#lib/events/pointer-drag.js';

/** A press on an element that records pointer capture, as a browser's element does. */
function press(button: number) {
	const captured = new Set<number>();
	const element = {
		setPointerCapture: vi.fn((id: number) => captured.add(id)),
		hasPointerCapture: (id: number) => captured.has(id)
	};
	const preventDefault = vi.fn();
	const event = { button, pointerId: 7, currentTarget: element, preventDefault };
	return { element, preventDefault, event: event as unknown as Parameters<typeof startDrag>[0] };
}

describe('startDrag', () => {
	it('captures a primary-button press, cancels its default and focuses the target', () => {
		const { element, preventDefault, event } = press(0);
		const focus = vi.fn();

		expect(startDrag(event, { focus } as unknown as HTMLElement)).toBe(true);

		expect(element.setPointerCapture).toHaveBeenCalledExactlyOnceWith(7);
		expect(preventDefault).toHaveBeenCalledExactlyOnceWith();
		expect(focus).toHaveBeenCalledExactlyOnceWith();
		expect(isDragging(event)).toBe(true);
	});

	it('ignores a press with another button', () => {
		const { element, preventDefault, event } = press(1);
		const focus = vi.fn();

		expect(startDrag(event, { focus } as unknown as HTMLElement)).toBe(false);

		expect(element.setPointerCapture).not.toHaveBeenCalled();
		expect(preventDefault).not.toHaveBeenCalled();
		expect(focus).not.toHaveBeenCalled();
		expect(isDragging(event)).toBe(false);
	});
});

describe('innerBox', () => {
	it('is the box inside the element’s border', () => {
		const element = {
			getBoundingClientRect: () => ({ left: 10, top: 20 }),
			clientLeft: 2,
			clientTop: 3,
			clientWidth: 100,
			clientHeight: 50
		} as unknown as Element;

		expect(innerBox(element)).toEqual({ left: 12, top: 23, right: 112, bottom: 73 });
	});
});
