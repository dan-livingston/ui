<!--
	A modal alert dialog, following the WAI-ARIA alert dialog pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/
	A native <dialog> with role="alertdialog", opened as a modal by createModal, which also keeps Tab
	cycling within it. Its message is its accessible description, and its cancel button, the least
	destructive action, comes first so it takes focus on opening.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import Button from '../button/Button.svelte';
	import { composed } from '../events/composed.js';
	import { describedBy } from '../forms/described-by.js';
	import { createModal } from '../modal/modal.svelte.js';
	import type { AlertDialogProps } from './alert-dialog.js';

	let {
		heading,
		description,
		cancelLabel,
		actions,
		open = $bindable(false),
		onopenchange,
		class: className,
		ref = $bindable(),
		'aria-describedby': consumerDescribedBy,
		onclose: consumerOnclose,
		onkeydown: consumerOnkeydown,
		...rest
	}: AlertDialogProps = $props();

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
	class={['alert-dialog', className]}
	role="alertdialog"
	aria-modal="true"
	aria-labelledby={headingId}
	aria-describedby={describedBy(descriptionId, consumerDescribedBy)}
	onclose={composed(consumerOnclose, modal.onclose)}
	onkeydown={composed(consumerOnkeydown, modal.onkeydown)}
>
	<h2 id={headingId} class="heading">{@render heading()}</h2>
	<p id={descriptionId} class="description">{description}</p>
	<div class="actions">
		<Button onclick={modal.close}>{cancelLabel}</Button>
		{@render actions?.()}
	</div>
</dialog>

<style>
	:where(.alert-dialog) {
		box-sizing: border-box;
		inline-size: 28rem;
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

	:where(.description) {
		margin-block: var(--ui-space-1) 0;
		color: var(--ui-color-fg-muted);
	}

	:where(.actions) {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--ui-space-2);
		margin-block-start: var(--ui-space-4);
	}
</style>
