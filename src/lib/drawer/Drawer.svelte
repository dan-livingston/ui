<!--
	A modal dialog that opens along an edge of the viewport, following the WAI-ARIA dialog (modal)
	pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
	A native <dialog> opened as a modal by createModal, which also keeps Tab cycling within it. A click
	on the page behind it closes it, as the open drawer leaves that page visible beside it.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import '../icon-button/icon-button.css';
	import { composed } from '../events/composed.js';
	import { describedBy } from '../forms/described-by.js';
	import { dismissOnBackdrop } from '../modal/backdrop.js';
	import { createModal } from '../modal/modal.svelte.js';
	import type { DrawerProps } from './drawer.js';

	let {
		heading,
		children,
		description,
		closeLabel,
		open = $bindable(false),
		onopenchange,
		side = 'end',
		class: className,
		ref = $bindable(),
		'aria-describedby': consumerDescribedBy,
		onclose: consumerOnclose,
		onkeydown: consumerOnkeydown,
		onpointerdown: consumerOnpointerdown,
		onclick: consumerOnclick,
		...rest
	}: DrawerProps = $props();

	const id = $props.id();
	const headingId = `${id}-heading`;
	const descriptionId = `${id}-description`;

	const modal = createModal({
		get open() {
			return open;
		},
		set open(value) {
			open = value;
		},
		get onopenchange() {
			return onopenchange;
		}
	});

	const backdrop = dismissOnBackdrop(modal.close);
</script>

<dialog
	{...rest}
	bind:this={ref}
	{@attach modal.attach}
	class={['drawer', side, className]}
	role={undefined}
	aria-modal="true"
	aria-labelledby={headingId}
	aria-describedby={describedBy(description && descriptionId, consumerDescribedBy)}
	onclose={composed(consumerOnclose, modal.onclose)}
	onkeydown={composed(consumerOnkeydown, modal.onkeydown)}
	onpointerdown={composed(consumerOnpointerdown, backdrop.onpointerdown)}
	onclick={composed(consumerOnclick, backdrop.onclick)}
>
	<h2 id={headingId} class={['heading', closeLabel && 'beside-close']}>{@render heading()}</h2>
	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}
	<div class="content">{@render children()}</div>
	{#if closeLabel}
		<button
			type="button"
			class="close"
			data-ui-icon-button
			aria-label={closeLabel}
			onclick={modal.close}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
		</button>
	{/if}
</dialog>

<style>
	:where(.drawer) {
		box-sizing: border-box;
		position: fixed;
		margin: 0;
		padding: var(--ui-space-4);
		overflow: auto;
		border: none;
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;

		/* Nested, so Svelte scopes it inside :where(). It inherits from the drawer, token overrides included. */
		&::backdrop {
			background: var(--ui-color-backdrop);
		}
	}

	/* Each side keeps 4rem of the page clear beside it on every viewport, to click to close it. */
	:where(.start, .end) {
		inset-block: 0;
		inline-size: var(--drawer-inline-size, 20rem);
		max-inline-size: calc(100% - 2 * var(--ui-space-8));
		block-size: 100%;
		max-block-size: none;
	}

	:where(.start) {
		inset-inline-start: 0;
		inset-inline-end: auto;
		border-inline-end: var(--ui-border-width) solid var(--ui-color-border);
	}

	:where(.end) {
		inset-inline-start: auto;
		inset-inline-end: 0;
		border-inline-start: var(--ui-border-width) solid var(--ui-color-border);
	}

	:where(.top, .bottom) {
		inset-inline: 0;
		inline-size: 100%;
		max-inline-size: none;
		block-size: var(--drawer-block-size, auto);
		max-block-size: calc(100% - 2 * var(--ui-space-8));
	}

	:where(.top) {
		inset-block-start: 0;
		inset-block-end: auto;
		border-block-end: var(--ui-border-width) solid var(--ui-color-border);
	}

	:where(.bottom) {
		inset-block-start: auto;
		inset-block-end: 0;
		border-block-start: var(--ui-border-width) solid var(--ui-color-border);
	}

	:where(.heading) {
		margin: 0;
		font-size: var(--ui-font-size-heading);
		font-weight: var(--ui-font-weight-heading);
		line-height: var(--ui-line-height-heading);
	}

	:where(.beside-close) {
		padding-inline-end: calc(var(--ui-icon-size) + 2 * var(--ui-space-2));
	}

	:where(.description) {
		margin-block: var(--ui-space-1) 0;
		color: var(--ui-color-fg-muted);
	}

	:where(.content) {
		margin-block-start: var(--ui-space-4);
	}

	:where(.close) {
		position: absolute;
		inset-block-start: var(--ui-space-3);
		inset-inline-end: var(--ui-space-3);
	}
</style>
