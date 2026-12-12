import { focusableElements, inTabOrder } from './focusable.js';

/** An element that can take focus from Tab, as `tabOrder` sees it. */
export interface TabCandidate {
	tabIndex: number;
	/** A named radio button's `name`; a group of them is one tab stop. */
	radioGroup?: string;
	checked?: boolean;
}

/**
 * The tab stops among `candidates`, given in document order, in the order Tab visits them: positive
 * `tabindex` first, ascending, then the rest. A radio group is one stop, at its checked radio or,
 * with none checked, its first.
 */
export function tabOrder<T extends TabCandidate>(candidates: T[]): T[] {
	const stops = candidates.filter((candidate) => {
		if (candidate.radioGroup === undefined) return true;
		const group = candidates.filter((other) => other.radioGroup === candidate.radioGroup);
		return (group.find((radio) => radio.checked) ?? group[0]) === candidate;
	});
	const positive = stops
		.filter((stop) => stop.tabIndex > 0)
		.sort((a, b) => a.tabIndex - b.tabIndex);
	return [...positive, ...stops.filter((stop) => stop.tabIndex <= 0)];
}

/** Whether `node` comes after `reference` in the document, and isn't inside it. */
export const follows = (reference: Node, node: Node): boolean =>
	Boolean(reference.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);

/** The elements in `root` that Tab stops on, in the order it visits them. */
export function tabStops(root: ParentNode): HTMLElement[] {
	const candidates = focusableElements(root)
		.filter(
			(element) => inTabOrder(element) && element.checkVisibility({ visibilityProperty: true })
		)
		.map((element) => {
			const radio = element instanceof HTMLInputElement && element.type === 'radio';
			return {
				element,
				tabIndex: element.tabIndex,
				radioGroup: radio && element.name ? element.name : undefined,
				checked: radio && element.checked
			};
		});
	return tabOrder(candidates).map(({ element }) => element);
}
