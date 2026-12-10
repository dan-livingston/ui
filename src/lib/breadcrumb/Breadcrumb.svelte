<!--
	A trail of links to the current page's ancestors, following the WAI-ARIA breadcrumb pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { BreadcrumbProps } from './breadcrumb.js';

	let {
		items,
		label,
		item: itemContent,
		separator,
		class: className,
		ref = $bindable(),
		...rest
	}: BreadcrumbProps = $props();
</script>

<nav {...rest} bind:this={ref} class={['breadcrumb', className]} aria-label={label}>
	<ol class="list">
		{#each items as item, index (index)}
			<li class="item">
				{#if index > 0}
					<span class="separator" aria-hidden="true">
						{#if separator}
							{@render separator()}
						{:else}
							/
						{/if}
					</span>
				{/if}
				<!-- The consumer's href is already resolved: a library can't call SvelteKit's resolve(). -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					class="link"
					href={item.href}
					aria-current={index === items.length - 1 ? 'page' : undefined}
				>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
					{#if itemContent}
						{@render itemContent(item)}
					{:else}
						{item.label}
					{/if}
				</a>
			</li>
		{/each}
	</ol>
</nav>

<style>
	:where(.breadcrumb) {
		color: var(--ui-color-fg);
	}

	:where(.list) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:where(.item) {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	:where(.separator) {
		display: inline-flex;
		color: var(--ui-color-fg-muted);
	}

	:where(.link) {
		border-radius: var(--ui-radius-sm);
		color: var(--ui-color-accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;

		@media (forced-colors: active) {
			color: LinkText;
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-focus-ring-width);
		}

		&:where([aria-current='page']) {
			color: var(--ui-color-fg);
			text-decoration: none;

			@media (forced-colors: active) {
				color: CanvasText;
			}
		}
	}
</style>
