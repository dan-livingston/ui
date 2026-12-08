/** Resolves after `ms` milliseconds, for behavior that runs on a timer. */
export const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
