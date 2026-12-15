/** A drawn portrait on a colored ground, as a data URL so stories load it without a request. */
export const portrait = (ground: string) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${ground}"/><circle cx="32" cy="26" r="12" fill="oklch(85% 0.05 60)"/><path d="M10 64c0-14 10-22 22-22s22 8 22 22z" fill="oklch(40% 0.08 280)"/></svg>`
	)}`;

/** A source no browser can decode, so the avatar falls back to its initials. */
export const brokenPortrait = 'data:image/png;base64,AAAA';
