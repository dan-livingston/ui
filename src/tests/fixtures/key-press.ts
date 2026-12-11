type Modifier = 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey';

/** A key pressed with the modifiers `held`, and no others, for logic that reads a keyboard event. */
export const press = (key: string, held: Partial<Record<Modifier, boolean>> = {}) => ({
	key,
	shiftKey: false,
	altKey: false,
	ctrlKey: false,
	metaKey: false,
	...held
});
