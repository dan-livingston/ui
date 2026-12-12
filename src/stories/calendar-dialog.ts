/* Play steps shared by the stories of every component that opens a calendar in a dialog. */
import type { StoryContext } from '@storybook/sveltekit';
import { expect, within } from 'storybook/test';

/** The open calendar's dialog, which makes the rest of the page inert, so it's found from the document. */
export const openDialog = ({ canvasElement }: StoryContext) =>
	within(canvasElement.ownerDocument.body).getByRole('dialog');

/** Opens the calendar from the button named `args.buttonLabel`, so the dialog and the first selected date show. */
export async function openCalendar(context: StoryContext) {
	const { args, canvas, userEvent } = context;
	await userEvent.click(canvas.getByRole('button', { name: String(args.buttonLabel) }));
	const dialog = openDialog(context);
	await expect(dialog).toBeVisible();
	await expect(within(dialog).getAllByRole('gridcell', { selected: true })[0]).toHaveFocus();
}
