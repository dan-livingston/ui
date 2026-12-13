<!--
	A sidebar landmark that collapses into a drawer on narrow screens. The APG has no sidebar pattern;
	its toggle follows the disclosure pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
	The drawer is the landmark itself, opened as a popover, so the toggle works before hydration,
	Escape and a click outside close it, and focus returns to the toggle. Wider than the breakpoint
	the closed popover shows in place.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { MediaQuery } from 'svelte/reactivity';
	import '../icon-button/icon-button.css';
	import Button from '../button/Button.svelte';
	import { composed, type ElementEvent } from '../events/composed.js';
	import { tabStops } from '../focus/tab-stops.js';
	import { sidebarWideQuery, type SidebarProps } from './sidebar.js';

	let {
		toggle,
		children,
		landmark = 'navigation',
		closeLabel,
		open = $bindable(false),
		onopenchange,
		class: className,
		style,
		ref = $bindable(),
		id: consumerId,
		ontoggle: consumerOntoggle,
		...rest
	}: SidebarProps = $props();

	const generatedId = $props.id();
	const panelId = $derived(consumerId ?? `${generatedId}-panel`);

	// Its own handle on the element: `ref` follows whatever the parent passes.
	let panel = $state<HTMLElement>();
	// False on the server, so the first render doesn't depend on the viewport.
	const wide = new MediaQuery(sidebarWideQuery, false);

	const isOpen = (element: HTMLElement) => element.matches(':popover-open');

	function report(next: boolean) {
		if (next === open) return;
		open = next;
		onopenchange?.(next);
	}

	$effect(() => {
		if (!panel) return;
		panel.togglePopover(open && !wide.current);
	});

	function attach(node: HTMLElement) {
		panel = node;
		// The toggle opens the drawer natively, so a user may open it before the page hydrates.
		if (isOpen(node)) report(true);
	}

	// Fires once the drawer has opened or closed, from the toggle, the close button, Escape, a click
	// outside or the effect above, so `open` follows each of them. Not beforetoggle: the effect would
	// then run while the browser is still showing the popover, which throws.
	function ontoggle(event: ElementEvent<ToggleEvent, HTMLElement>) {
		report(event.newState === 'open');
	}

	// Browsers move Tab from the toggle into the open drawer, its popover's invoker, but WebKit skips
	// the drawer when the click that focused the toggle landed on an element inside it, such as an
	// icon, so Tab is moved here in every engine.
	function ontogglekeydown(event: KeyboardEvent) {
		if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)
			return;
		if (!panel || !isOpen(panel)) return;
		const [first] = tabStops(panel);
		if (!first) return;
		event.preventDefault();
		first.focus();
	}

	let toggleButton = $state<HTMLButtonElement | null>();
	let pressingToggle = false;

	// A drawer left open behind focus would cover the element focus moved to. That includes the
	// toggle, which the drawer usually covers, unless a press on it moved focus: its click then closes
	// the drawer itself, which closing here first would undo by opening it again.
	function onfocusout(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (!next || !panel || !isOpen(panel) || panel.contains(next)) return;
		if (next === toggleButton && pressingToggle) return;
		panel.hidePopover();
	}
</script>

<svelte:window onpointerup={() => (pressingToggle = false)} />

<div class={['sidebar', className]} {style} {onfocusout}>
	<!-- A wrapper, since this component's styles can't reach Button's own element to hide it. -->
	<span class="toggle">
		<Button
			bind:ref={toggleButton}
			aria-expanded={open}
			aria-controls={panelId}
			popovertarget={panelId}
			onpointerdown={() => (pressingToggle = true)}
			onkeydown={ontogglekeydown}
		>
			{@render toggle()}
		</Button>
	</span>
	<svelte:element
		this={landmark === 'complementary' ? 'aside' : 'nav'}
		{...rest}
		bind:this={ref}
		{@attach attach}
		id={panelId}
		class="panel"
		popover="auto"
		ontoggle={composed(consumerOntoggle, ontoggle)}
	>
		{#if closeLabel}
			<button
				type="button"
				class="close"
				data-ui-icon-button
				aria-label={closeLabel}
				popovertarget={panelId}
				popovertargetaction="hide"
			>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
			</button>
		{/if}
		{@render children()}
	</svelte:element>
</div>

<style>
	:where(.sidebar) {
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.toggle) {
		display: contents;
	}

	:where(.panel) {
		box-sizing: border-box;
		position: fixed;
		inset-block: 0;
		inset-inline-start: 0;
		inset-inline-end: auto;
		inline-size: var(--sidebar-inline-size, 16rem);
		max-inline-size: calc(100% - 2 * var(--ui-space-8));
		block-size: 100%;
		max-block-size: none;
		margin: 0;
		padding-block: var(--ui-space-4);
		padding-inline: var(--ui-space-4);
		overflow: auto;
		border: none;
		border-inline-end: var(--ui-border-width) solid var(--ui-color-border);
		background: var(--ui-color-bg);
		color: inherit;
		box-shadow: var(--ui-shadow-popover) var(--ui-color-shadow);
		font: inherit;

		/* Nested, so Svelte scopes it inside :where(). It inherits from the drawer, token overrides included. */
		&::backdrop {
			background: var(--ui-color-backdrop);
		}
	}

	:where(.close) {
		margin-block-end: var(--ui-space-2);
		margin-inline-start: auto;
	}

	/* Repeats sidebarWideQuery in sidebar.ts: a media query can't read a custom property. */
	@media (width >= 48rem) {
		:where(.toggle, .close) {
			display: none;
		}

		/* Wide screens have room for the sidebar, so the closed popover shows in place. */
		:where(.panel) {
			display: block;
			position: static;
			inset: auto;
			inline-size: auto;
			max-inline-size: none;
			block-size: auto;
			padding: 0;
			overflow: visible;
			border: none;
			background: transparent;
			box-shadow: none;
		}
	}
</style>
