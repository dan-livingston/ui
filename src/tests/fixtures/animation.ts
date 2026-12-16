/**
 * Holds the first animation on `element` at `share` of its run, so a test can measure where it is.
 * An animation that repeats starts its next run at a `share` of 1.
 */
export function holdAnimation(element: Element, share: number): void {
	const [animation] = element.getAnimations();
	animation.pause();
	animation.currentTime = Number(animation.effect!.getComputedTiming().duration) * share;
}
