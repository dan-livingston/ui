import { vi } from 'vitest';

/**
 * A consumer handler that records whether the popup `popup` returns was open when it ran, to show
 * the consumer's handler runs before the component's own.
 */
export function consumerHandler(popup: () => Element) {
	const openWhenCalled: boolean[] = [];
	const handler = vi.fn((event: Event) => {
		openWhenCalled.push(popup().matches(':popover-open'));
		return event;
	});
	return { handler, openWhenCalled };
}
