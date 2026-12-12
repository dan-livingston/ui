/** Resolves after `ms` milliseconds, for behavior that runs on a timer. */
export const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits longer than typeahead does before starting a new search. */
export const typeaheadPause = () => wait(600);

/** Resolves two frames from now, after the browser has scrolled for a key or an observer reported. */
export const frames = () =>
	new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
