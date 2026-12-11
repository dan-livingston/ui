/** An `aria-describedby` value listing the IDs given, in order, or undefined when there are none. */
export function describedBy(...ids: (string | false | null | undefined)[]): string | undefined {
	return ids.filter(Boolean).join(' ') || undefined;
}

/** The IDs of a form field's description and error, derived from the field's generated ID. */
export const fieldIds = (id: string) => ({
	description: `${id}-description`,
	error: `${id}-error`
});

interface FieldMessages {
	description?: string;
	error?: string;
}

/**
 * The `aria-describedby` of the form field with the generated ID `id`: its description and error,
 * each only while shown, then the consumer's own IDs.
 */
export function fieldDescribedBy(
	id: string,
	{ description, error }: FieldMessages,
	consumer?: string | null
): string | undefined {
	const ids = fieldIds(id);
	return describedBy(description && ids.description, error && ids.error, consumer);
}
