import { toaster } from './toaster.ts';

export async function saveDraft(): Promise<void> {
	const id = toaster.show('Saving draft…', { duration: Infinity });
	// Stands in for a request to the server.
	await new Promise((resolve) => setTimeout(resolve, 1000));
	toaster.success('Draft saved.', { id });
}
