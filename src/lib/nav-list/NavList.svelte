<!--
	A vertical list of links for a sidebar, in sections under optional headings, with the link to the
	page being shown marked as current. It isn't a landmark itself, so it sits inside one, such as
	Sidebar. The APG has no pattern for a list of links; the closest is the breadcrumb pattern, whose
	list of links marks the current page with aria-current, though its links aren't in sections:
	https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/
	Each section is a list, named by its heading: https://www.w3.org/TR/wai-aria-1.2/#list
-->
<script lang="ts" generics="T extends NavListLink">
	import '../styles/tokens.css';
	import type { NavListLink, NavListProps } from './nav-list.js';

	let {
		sections,
		current,
		trailing,
		class: className,
		ref = $bindable(),
		...rest
	}: NavListProps<T> = $props();

	const id = $props.id();
	const headingId = (index: number) => `${id}-heading-${index}`;
</script>

<div {...rest} bind:this={ref} class={['nav-list', className]}>
	{#each sections as section, index (index)}
		<div class="section">
			{#if section.heading}
				<p class="heading" id={headingId(index)}>{section.heading}</p>
			{/if}
			<ul class="links" aria-labelledby={section.heading ? headingId(index) : undefined}>
				{#each section.links as link, linkIndex (linkIndex)}
					<li>
						<!-- The consumer's href is already resolved: a library can't call SvelteKit's resolve(). -->
						<!-- eslint-disable svelte/no-navigation-without-resolve -->
						<a
							class="link"
							href={link.href}
							aria-current={link.href === current ? 'page' : undefined}
						>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
							<!-- The space between the spans keeps the label and trailing content apart in the link's name. -->
							<span class="label">{link.label}</span>
							{#if trailing}
								<span class="trailing">{@render trailing(link)}</span>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

<style>
	:where(.nav-list) {
		display: grid;
		gap: var(--ui-space-4);
		color: var(--ui-color-fg);
		font: inherit;
	}

	/* Sized in em, so it follows the list's own text. */
	:where(.heading) {
		margin: 0;
		margin-block-end: var(--ui-space-1);
		padding-inline: var(--ui-space-2);
		color: var(--ui-color-fg-muted);
		font-size: 0.75em;
		font-weight: var(--ui-font-weight-heading);
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	:where(.links) {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where(.link) {
		display: flex;
		align-items: baseline;
		gap: var(--ui-space-2);
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-2);
		border-radius: var(--ui-radius-md);
		color: inherit;
		text-decoration: none;

		/* Engines force a link's color differently, Firefox drawing the current page as plain text. */
		@media (forced-colors: active) {
			color: LinkText;
		}

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}

		/* The weight marks the current page beside its background, which forced colors replace. */
		&:where([aria-current='page']) {
			background: color-mix(in oklch, var(--ui-color-accent) 15%, var(--ui-color-bg));
			font-weight: var(--ui-font-weight-heading);

			@media (forced-colors: active) {
				background: SelectedItem;
				color: SelectedItemText;
			}
		}
	}

	:where(.label) {
		min-inline-size: 0;
		overflow-wrap: anywhere;
	}

	:where(.trailing) {
		flex: none;
		margin-inline-start: auto;
		color: var(--ui-color-fg-muted);
		font-variant-numeric: tabular-nums;

		/* Takes the link's own system color, which the muted color would otherwise be forced away from. */
		@media (forced-colors: active) {
			color: LinkText;
		}
	}

	:where([aria-current='page'] > .trailing) {
		@media (forced-colors: active) {
			color: SelectedItemText;
		}
	}
</style>
