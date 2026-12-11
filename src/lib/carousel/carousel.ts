import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { ValuedItem } from '../list-navigation/list-navigation.js';

export interface CarouselSlide extends Omit<ValuedItem, 'disabled'> {
	/** The slide's accessible name, and its picker tab's. */
	label: string;
}

/** Turns on automatic rotation, with the labels of the control that stops and restarts it. */
export interface CarouselRotation {
	/** Milliseconds each slide shows before the next. */
	interval: number;
	startLabel: string;
	stopLabel: string;
}

/** Attributes Carousel sets on its element itself; consumers can't override them. */
type OwnedCarouselAttribute =
	'role' | 'aria-roledescription' | 'aria-label' | 'children' | `bind:${string}`;

interface CarouselOwnProps {
	/**
	 * The carousel's accessible name. Leave it out when the carousel has a visible label, and pass
	 * that label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	/** What assistive technology calls the carousel in place of "region", such as "carousel". */
	roleDescription: string;
	/**
	 * What assistive technology calls each slide in place of "group", such as "slide". Unused with
	 * `pickerLabel`, which makes each slide a tab panel.
	 */
	slideRoleDescription: string;
	/** Slide values must be unique. */
	slides: CarouselSlide[];
	/** The shown slide's value. Defaults to the first slide. */
	value?: string;
	previousLabel: string;
	nextLabel: string;
	/** The name of a tablist with a tab for each slide. Leave it out for no tablist. */
	pickerLabel?: string;
	/**
	 * Rotates through the slides on a timer, with a control to stop and restart it. Rotation pauses
	 * while the pointer is over the carousel, and stops whenever keyboard focus moves to anything in it,
	 * or any focus to a slide's content.
	 */
	rotation?: CarouselRotation;
	slide: Snippet<[CarouselSlide]>;
	onchange?: (value: string) => void;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the carousel's region. */
export interface CarouselProps
	extends
		CarouselOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedCarouselAttribute | keyof CarouselOwnProps> {}
