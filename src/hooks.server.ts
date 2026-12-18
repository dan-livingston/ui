import type { Handle } from '@sveltejs/kit/hooks';
import { colorSchemeScript } from '@dan-livingston/ui';

/** Puts the library's color scheme script in `app.html`'s head, which can't import it itself. */
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%color-scheme-script%', `<script>${colorSchemeScript}</script>`)
	});
