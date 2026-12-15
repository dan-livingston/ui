/** Whether `text` contains `query`, ignoring case and the space around the query. */
export const textContains = (text: string, query: string) =>
	text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
