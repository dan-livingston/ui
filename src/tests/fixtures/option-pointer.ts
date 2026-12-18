import { expect } from 'vitest';
import { commands, userEvent, type Locator } from 'vitest/browser';
import { wait } from './wait.js';

// Lists ignore a pointermove that goes nowhere (pointer-moved.ts), and an earlier test can leave the
// pointer on the very point a hover aims at, so each move here starts from the page's corner.
const corner = { x: 0, y: 0 };

/** Moves the pointer onto `option` from the page's corner, so the list sees it move there. */
export async function hoverOption(option: Locator): Promise<void> {
	await commands.movePointer([corner], 1);
	await userEvent.hover(option);
}

/**
 * Moves the pointer onto the option that the bottom edge of `listbox`, scrolled to show a part of
 * it, cuts off, and returns that option. `userEvent.hover` would scroll the option into view itself
 * before moving the pointer onto it, so this moves the pointer directly.
 */
export async function hoverClippedOption(listbox: Locator): Promise<HTMLElement | SVGElement> {
	const list = listbox.element().getBoundingClientRect();
	const clipped = listbox
		.getByRole('option')
		.elements()
		.find((option) => {
			const { top, bottom } = option.getBoundingClientRect();
			return top < list.bottom - 4 && bottom > list.bottom;
		});
	expect(clipped).toBeDefined();
	const { left, top } = clipped!.getBoundingClientRect();
	await commands.movePointer([corner], 1);
	await commands.movePointer([{ x: left + 8, y: top + 2 }], 1);
	return clipped!;
}

/**
 * Waits for the `pointermove` WebKit fires a moment after a list scrolls under a resting pointer, so
 * a test can check the highlight once it has come or not.
 */
export const scrollUnderPointerSettled = () => wait(300);
