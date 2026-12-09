<!--
	A modal dialog, following the WAI-ARIA dialog (modal) pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
	A native <dialog> opened as a modal by createModal, which also keeps Tab cycling within it.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import { describedBy } from '../forms/described-by.js';
	import { createModal } from '../modal/modal.svelte.js';
	import type { DialogProps } from './dialog.js';

	let {
		heading,
		children,
		description,
		closeLabel,
		open = $bindable(false),
		onopenchange,
		class: className,
		ref = $bindable(),
		'aria-describedby': consumerDescribedBy,
		onclose: consumerOnclose,
		onkeydown: consumerOnkeydown,
		...rest
	}: DialogProps = $props();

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
</script>

<dialog
	{...rest}
	bind:this={ref}
	{@attach modal.attach}
	class={['dialog', className]}
	role={undefined}
	aria-modal="true"
	aria-labelledby={headingId}
	aria-describedby={describedBy(description && descriptionId, consumerDescribedBy)}
	onclose={composed(consumerOnclose, modal.onclose)}
	onkeydown={composed(consumerOnkeydown, modal.onkeydown)}
>
	<h2 id={headingId} class={['heading', closeLabel && 'beside-close']}>{@render heading()}</h2>
	{#if description}
		<p id={descriptionId} class="description">{description}</p>
	{/if}
	<div class="content">{@render children()}</div>
	{#if closeLabel}
		<button type="button" class="close" aria-label={closeLabel} onclick={modal.close}>
			<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
		</button>
	{/if}
</dialog>

<style>
	:where(.dialog) {
		box-sizing: border-box;
		inline-size: 32rem;
		max-inline-size: calc(100% - 2 * var(--ui-space-4));
		max-block-size: calc(100% - 2 * var(--ui-space-4));
		padding: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;

		/* Nested, so Svelte scopes it inside :where(). It inherits from the dialog, token overrides included. */
		&::backdrop {
			background: var(--ui-color-backdrop);
		}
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
		display: grid;
		padding: var(--ui-space-1);
		border: none;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: inherit;
		cursor: pointer;

		&:where(:hover) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: 0;
		}

		& :where(svg) {
			inline-size: var(--ui-icon-size);
			block-size: var(--ui-icon-size);
			fill: none;
			stroke: currentColor;
			stroke-width: 1.5;
		}
	}
</style>
