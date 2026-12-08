/** An event as Svelte hands it to a handler on an element of type `T`. */
export type ElementEvent<E extends Event, T extends EventTarget> = E & {
	currentTarget: EventTarget & T;
};

/**
 * A handler that runs the consumer's handler first and then the component's own, unless the
 * consumer prevented the default.
 */
export function composed<E extends Event, T extends EventTarget>(
	consumer: ((event: ElementEvent<E, T>) => unknown) | null | undefined,
	own: (event: ElementEvent<E, T>) => void
): (event: ElementEvent<E, T>) => void {
	return (event) => {
		consumer?.(event);
		if (!event.defaultPrevented) own(event);
	};
}
