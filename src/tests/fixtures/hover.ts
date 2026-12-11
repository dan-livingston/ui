import { userEvent } from 'vitest/browser';
import { addToBody } from './add-to-body.js';

/**
 * Adds a button to the end of the page and moves the pointer onto it, so a pointer an earlier test
 * left where a component now renders can't hover it: a hover that doesn't move fires no
 * `pointerenter`. Returns the button.
 */
export async function hoverOutside(): Promise<HTMLElement> {
	const outside = addToBody('<button type="button">Outside</button>') as HTMLElement;
	await userEvent.hover(outside);
	return outside;
}
