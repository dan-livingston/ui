<!--
	A site's navigation: links, and buttons that each show a list of links, following the WAI-ARIA
	disclosure navigation menu example: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/
	The APG asks site navigation not to use the menu role, whose keys and announcements suit an
	application's commands rather than links.

	As in the example, Tab visits every link and button in order; a click, Enter or Space shows or
	hides a button's list, closing any other; Escape closes the open list, returning focus to its
	button; and the list also closes when focus leaves the navigation. The arrows and Home and End,
	which the example adds, move along the top level and down an open list. Lists open in the top
	layer, so no ancestor clips them, and follow their button in the DOM, so Tab moves through one as
	if it sat in the page there.
-->
<script lang="ts">
	import '../popup/surface.css';
	import '../styles/tokens.css';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { focusedIn, focusLeft } from '../focus/focusable.js';
	import { focusForKey } from '../list-navigation/focus-for-key.js';
	import { createPopup } from '../popup/create-popup.js';
	import {
		isSection,
		movedIndex,
		navigationMove,
		type NavigationMenuItem,
		type NavigationMenuProps,
		type NavigationMenuSection
	} from './navigation-menu.js';

	let {
		items,
		label,
		current,
		item: itemContent,
		class: className,
		ref = $bindable(),
		onkeydown: consumerOnkeydown,
		onfocusout: consumerOnfocusout,
		...rest
	}: NavigationMenuProps = $props();

	const id = $props.id();
	const listId = (index: number) => `${id}-list-${index}`;
	const popupFor = (index: number) => createPopup(listId(index));

	/**
	 * The section whose list is shown; one at a time is. Internal, as MenuButton's open state is:
	 * focus leaving or a followed link closes it, so a bound value would only echo that. Held by the section itself, not its index,
	 * so new `items` without it close the list rather than open whatever takes its place.
	 */
	let openSection: NavigationMenuSection | undefined = $state.raw();
	let openIndex = $derived(openSection ? items.indexOf(openSection) : -1);

	const buttons: HTMLButtonElement[] = $state([]);
	const lists: HTMLUListElement[] = $state([]);

	/**
	 * Closes the open list. Focus inside it would be lost to the body as it hides, so it returns to
	 * the list's button first; focus that already left stays where it went.
	 */
	function close() {
		if (openIndex !== -1 && focusedIn(lists[openIndex])) buttons[openIndex].focus();
		openSection = undefined;
	}

	// Safari on macOS doesn't focus a button it presses, so the press would move focus from the open
	// list to the body, closing it, and the click would open it again. Keeping focus in the list lets
	// the click close it: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus
	function onButtonMousedown(event: MouseEvent, index: number) {
		if (openIndex === index) event.preventDefault();
	}

	function onButtonClick(
		event: ElementEvent<MouseEvent, HTMLButtonElement>,
		section: NavigationMenuSection
	) {
		// Safari on macOS doesn't focus a button it clicks, and Escape and the arrows need focus.
		event.currentTarget.focus();
		if (openSection === section) close();
		else openSection = section;
	}

	const topLevel = (nav: HTMLElement) => [
		...nav.querySelectorAll<HTMLElement>(':scope > ul > li > .control')
	];

	function onkeydown(event: ElementEvent<KeyboardEvent, HTMLElement>) {
		if (event.key === 'Escape') {
			if (openIndex === -1) return;
			// Keeps a dialog around the navigation from closing with the list.
			event.preventDefault();
			buttons[openIndex].focus();
			close();
			return;
		}

		const { direction } = getComputedStyle(event.currentTarget);
		const target = event.target as HTMLElement;
		/** Moves focus among `elements` as the key says, stopping at either end. */
		const moveAmong = (elements: HTMLElement[]) =>
			focusForKey(
				event,
				() => elements,
				(from, key) => {
					const move = navigationMove(key, direction);
					return move && movedIndex(elements.length, from, move);
				}
			);

		const list = lists.find((candidate) => candidate?.contains(target));
		if (list) {
			moveAmong([...list.querySelectorAll<HTMLElement>('.link')]);
			return;
		}
		// Down Arrow, or the arrow toward the end of the line, enters a button's open list.
		const button = buttons[openIndex];
		const first = lists[openIndex]?.querySelector<HTMLElement>('.link');
		if (target === button && first && navigationMove(event.key, direction) === 'next') {
			if (
				focusForKey(
					event,
					() => [button, first],
					() => 1
				) !== undefined
			)
				return;
		}
		moveAmong(topLevel(event.currentTarget));
	}

	function onfocusout(event: ElementEvent<FocusEvent, HTMLElement>) {
		if (openSection && focusLeft(event, event.currentTarget)) close();
	}
</script>

{#snippet content(entry: NavigationMenuItem)}
	{#if itemContent}
		{@render itemContent(entry)}
	{:else}
		{entry.label}
	{/if}
{/snippet}

<nav
	{...rest}
	bind:this={ref}
	class={['navigation-menu', className]}
	aria-label={label}
	onkeydown={composed(consumerOnkeydown, onkeydown)}
	onfocusout={composed(consumerOnfocusout, onfocusout)}
>
	<ul class="list">
		{#each items as entry, index (index)}
			<li class="item">
				{#if isSection(entry)}
					{@const popup = popupFor(index)}
					<button
						bind:this={buttons[index]}
						class="control"
						type="button"
						aria-expanded={openSection === entry}
						aria-controls={listId(index)}
						{...popup.anchor}
						onmousedown={(event) => onButtonMousedown(event, index)}
						onclick={(event) => onButtonClick(event, entry)}
					>
						<span>{@render content(entry)}</span>
						<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
							<path d="M4 6l4 4 4-4" />
						</svg>
					</button>
					<ul
						bind:this={lists[index]}
						id={listId(index)}
						class="links"
						data-ui-popup-surface
						{...popup.target({ open: openSection === entry, side: 'bottom', align: 'start' })}
					>
						{#each entry.links as link, linkIndex (linkIndex)}
							<li>
								<!-- The consumer's href is already resolved: a library can't call SvelteKit's resolve(). -->
								<!-- eslint-disable svelte/no-navigation-without-resolve -->
								<a
									class="link"
									href={link.href}
									aria-current={link.href === current ? 'page' : undefined}
									onclick={close}
								>
									<!-- eslint-enable svelte/no-navigation-without-resolve -->
									{@render content(link)}
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						class="control"
						href={entry.href}
						aria-current={entry.href === current ? 'page' : undefined}
					>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
						{@render content(entry)}
					</a>
				{/if}
			</li>
		{/each}
	</ul>
</nav>

<style>
	:where(.navigation-menu) {
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.list) {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where(.control) {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		margin: 0;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: none;
		border-radius: var(--ui-radius-md);
		background: transparent;
	}

	:where(.link) {
		display: block;
		padding: var(--ui-space-2);
		border-radius: var(--ui-radius-sm);
	}

	:where(.control, .link) {
		color: inherit;
		font: inherit;
		text-decoration: none;
		cursor: pointer;

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}

		/* An underline marks the current page in forced colors mode too, where color doesn't show. */
		&:where([aria-current='page']) {
			color: var(--ui-color-accent);
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 0.3em;
		}
	}

	/* Engines force a link's color differently, Firefox drawing the current page as plain text. */
	:where(a) {
		@media (forced-colors: active) {
			color: LinkText;
		}
	}

	:where(.chevron) {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;

		@media (prefers-reduced-motion: no-preference) {
			transition: rotate 150ms ease-out;
		}
	}

	:where([aria-expanded='true'] > .chevron) {
		rotate: 180deg;
	}

	/*
		popup.css and surface.css set the list's margin and padding. The list takes only the surface's
		panel, not its highlighted item: its links take Tab as page links do, with no highlight to move.
	*/
	:where(.links) {
		list-style: none;
		min-inline-size: var(--ui-menu-min-inline-size);
		/* 100% is the space below the button that the popup's position leaves it. */
		max-block-size: 100%;
		color: var(--ui-color-fg);
		font: inherit;
	}
</style>
