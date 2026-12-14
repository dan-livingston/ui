import type { ElementEvent } from '../events/composed.js';

/** What a `TextEntry` reads from the component around it, through getters. */
export interface TextEntrySource<T> {
	/** The value the field holds. */
	readonly value: T | undefined;
	/** The value as the field shows it, or `""` for none. */
	format(value: T | undefined): string;
	/** The value typed text names, as the field takes it, or undefined if it takes none. */
	parse(text: string): T | undefined;
	/** Whether the field always holds a value, so empty text reverts rather than clearing it. */
	readonly holdsValue?: boolean;
	/** Whether the field keeps its value, as a disabled or read-only one does. */
	readonly locked?: boolean;
	/** Sets the field's value, as the user changed it. */
	commit(next: T | undefined): void;
}

/**
 * The text of a field the user types a value into. It shows the value formatted, follows what the
 * user types, and takes the value the text names when `apply` is called, reverting text that names
 * none.
 */
export class TextEntry<T> {
	readonly #source: TextEntrySource<T>;

	/** The text the field shows. */
	text = $derived.by(() => this.#source.format(this.#source.value));

	constructor(source: TextEntrySource<T>) {
		this.#source = source;
	}

	/** Whether the text differs from the value, formatted, as after the user typed. */
	get unfinished(): boolean {
		return this.text !== this.#source.format(this.#source.value);
	}

	/** Takes the text as the value if it names one, clearing it if empty and allowed, else reverts it. */
	apply = () => {
		// Untouched text leaves the value alone, even one the field can't show.
		if (this.#source.locked || !this.unfinished) return;
		if (this.text.trim() === '' && !this.#source.holdsValue) this.#source.commit(undefined);
		else {
			const typed = this.#source.parse(this.text);
			if (typed !== undefined) this.#source.commit(typed);
		}
		this.showValue();
	};

	/** Drops any text the user typed, showing the value. */
	showValue = () => {
		this.text = this.#source.format(this.#source.value);
	};

	oninput = (event: ElementEvent<Event, HTMLInputElement>) => {
		this.text = event.currentTarget.value;
	};

	onkeydown = (event: KeyboardEvent) => {
		// Unfinished text would submit a value the field doesn't show.
		if (event.key === 'Enter' && !this.#source.locked && this.unfinished) {
			event.preventDefault();
			this.apply();
		}
	};
}
