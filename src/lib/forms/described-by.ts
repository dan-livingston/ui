/** An `aria-describedby` value listing the IDs given, in order, or undefined when there are none. */
export function describedBy(...ids: (string | false | null | undefined)[]): string | undefined {
	return ids.filter(Boolean).join(' ') || undefined;
}
