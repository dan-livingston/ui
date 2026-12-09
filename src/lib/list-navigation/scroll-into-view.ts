import type { Attachment } from 'svelte/attachments';

/** Scrolls the element into view within its scrolling list while `active` is true. */
export function scrollIntoViewWhen(active: boolean): Attachment<HTMLElement> {
	return (node) => {
		if (active) node.scrollIntoView({ block: 'nearest' });
	};
}
