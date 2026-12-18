<!--
	Controls to move between the pages of a long list, such as search results. The APG has no
	pagination pattern, so this is a navigation landmark, as the WAI-ARIA landmarks pattern
	describes (https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/), holding plain buttons or links
	that take Tab and Enter as usual. The current page is marked aria-current="page".

	Every page keeps its own element across page changes, so the control a user activates keeps
	focus. A previous or next control that disables itself at either end would drop focus to the
	page, so focus moves on to the current page instead, whatever changed the page: a button's click,
	or an app that navigates on the client and keeps focus on a link.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import '../styles/tokens.css';
	import { focusedIn } from '../focus/focusable.js';
	import {
		clampPage,
		lastPage,
		pageNumberFormat,
		paginationEntries,
		type PaginationProps
	} from './pagination.js';

	let {
		count,
		page = $bindable(1),
		label,
		previousLabel,
		nextLabel,
		pageLabel,
		href,
		siblingCount = 1,
		boundaryCount = 1,
		locale = 'en-US',
		onchange,
		class: className,
		ref = $bindable(),
		...rest
	}: PaginationProps = $props();

	let current = $derived(clampPage(page, count));
	let last = $derived(lastPage(count));
	let entries = $derived(paginationEntries(current, count, { siblingCount, boundaryCount }));
	let format = $derived(pageNumberFormat(locale));

	function commit(next: number) {
		if (next === page) return;
		page = next;
		onchange?.(next);
	}

	/** The nav, held apart from `ref`, which a consumer can overwrite. */
	let nav: HTMLElement | undefined;
	const holdNav: Attachment<HTMLElement> = (element) => {
		nav = element;
	};
	/** The previous or next control that had focus before the page changed, read before the DOM updates. */
	let focusedStep: Element | undefined;

	// Either end can disable the focused control: the page moving onto it, or the count onto the page.
	$effect.pre(() => {
		void [current, last];
		focusedStep = untrack(() => {
			const focused = nav && focusedIn(nav);
			return focused?.matches('.step') ? focused : undefined;
		});
	});

	$effect(() => {
		void [current, last];
		untrack(() => {
			if (focusedStep?.matches(':disabled, [aria-disabled="true"]')) {
				nav?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
			}
			focusedStep = undefined;
		});
	});
</script>

<!--
	The arrow's ink fills its viewBox, 20 units to the text's cap height, so it runs from the baseline
	to the cap height like a glyph beside it, and its 2.6-unit stroke stays near a regular stem's.
-->
{#snippet arrow(direction: 'previous' | 'next')}
	<svg class={['arrow', direction]} viewBox="0 0 11.3 20" aria-hidden="true">
		<path d={direction === 'previous' ? 'M10 1.3 1.3 10l8.7 8.7' : 'M1.3 1.3 10 10l-8.7 8.7'} />
	</svg>
{/snippet}

{#snippet step(direction: 'previous' | 'next', to: number, text: string)}
	{@const disabled = to < 1 || to > last}
	{#if href}
		<!--
			One element whether or not it's disabled, so focus can be followed off it as the page changes.
			Without an href an a has no role, so role="link" keeps it a link.
		-->
		<!-- The consumer's href is already resolved: a library can't call SvelteKit's resolve(). -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<a
			class={['step', direction]}
			href={disabled ? undefined : href(to)}
			rel={disabled ? undefined : direction === 'previous' ? 'prev' : 'next'}
			role={disabled ? 'link' : undefined}
			aria-disabled={disabled ? 'true' : undefined}
		>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{@render stepContent(direction, text)}
		</a>
	{:else}
		<button type="button" class={['step', direction]} {disabled} onclick={() => commit(to)}>
			{@render stepContent(direction, text)}
		</button>
	{/if}
{/snippet}

<!-- The arrow sits inline in the text's line, so it rests on the text's baseline. -->
{#snippet stepContent(direction: 'previous' | 'next', text: string)}
	{#if direction === 'previous'}
		<span>{@render arrow(direction)}{text}</span>
	{:else}
		<span>{text}{@render arrow(direction)}</span>
	{/if}
{/snippet}

<nav
	{...rest}
	bind:this={ref}
	{@attach holdNav}
	class={['pagination', className]}
	aria-label={label}
>
	{@render step('previous', current - 1, previousLabel)}
	<ul class="pages">
		{#each entries as entry (entry)}
			{#if typeof entry === 'number'}
				<li>
					{#if href}
						<!-- eslint-disable svelte/no-navigation-without-resolve -->
						<a
							class="page"
							href={href(entry)}
							aria-label={pageLabel?.(format(entry))}
							aria-current={entry === current ? 'page' : undefined}
						>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
							{format(entry)}
						</a>
					{:else}
						<button
							type="button"
							class="page"
							aria-label={pageLabel?.(format(entry))}
							aria-current={entry === current ? 'page' : undefined}
							onclick={() => commit(entry)}
						>
							{format(entry)}
						</button>
					{/if}
				</li>
			{:else}
				<li class="ellipsis" aria-hidden="true">…</li>
			{/if}
		{/each}
	</ul>
	{@render step('next', current + 1, nextLabel)}
</nav>

<style>
	:where(.pagination) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1);
		color: var(--ui-color-fg);
	}

	:where(.pages) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where(.page, .step) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		box-sizing: border-box;
		min-block-size: var(--ui-space-8);
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-2);
		border: var(--ui-border-width) solid transparent;
		border-radius: var(--ui-radius-md);
		background: transparent;
		color: inherit;
		font: inherit;
		text-decoration: none;
		cursor: pointer;

		&:where(:hover:not(:disabled, [aria-disabled='true'], [aria-current='page'])) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where(:disabled, [aria-disabled='true']) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	/* Narrower padding than the steps', so pages up to 99 all fit the same width. */
	:where(.page) {
		min-inline-size: var(--ui-space-8);
		padding-inline: var(--ui-space-1);
		font-variant-numeric: tabular-nums;

		&:where([aria-current='page']) {
			border-color: var(--ui-color-accent);
			background: var(--ui-color-accent);
			color: var(--ui-color-bg);
			cursor: default;

			@media (forced-colors: active) {
				background: SelectedItem;
				color: SelectedItemText;
			}
		}
	}

	:where(.ellipsis) {
		display: inline-flex;
		justify-content: center;
		min-inline-size: var(--ui-space-8);
		color: var(--ui-color-fg-muted);
	}

	/* An arrow is an atomic inline, which the line could otherwise break away from its text. */
	:where(.step > span) {
		white-space: nowrap;
	}

	:where(.arrow) {
		block-size: 1cap;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	:where(.arrow.previous) {
		margin-inline-end: var(--ui-space-1);
	}

	:where(.arrow.next) {
		margin-inline-start: var(--ui-space-1);
	}

	:where(.arrow:dir(rtl)) {
		scale: -1 1;
	}
</style>
