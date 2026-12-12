import { expect } from 'vitest';
import { page } from 'vitest/browser';

/** Asserts a date field's calendar dialog is closed, with no calendar rendered inside it. */
export async function expectClosed(): Promise<void> {
	await expect.element(page.getByRole('dialog', { includeHidden: true })).not.toBeVisible();
	await expect.element(page.getByRole('grid')).not.toBeInTheDocument();
}
