import { page, type Locator } from 'vitest/browser';

/** Opens the listbox `control` pops up and clicks the option named `name`, as a user would. */
export async function pickOption(control: Locator, name: string): Promise<void> {
	await control.click();
	await page.getByRole('option', { name, exact: true }).click();
}
