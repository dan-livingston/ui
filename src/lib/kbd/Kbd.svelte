<!--
	A key or key combination, as nested <kbd> elements, which HTML gives keystrokes made of several
	keys: https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-kbd-element. It has no
	role and no APG pattern; a control that handles the shortcut announces it with
	aria-keyshortcuts: https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts
-->
<script lang="ts">
	import '../styles/tokens.css';
	import '../visually-hidden/visually-hidden.css';
	import type { KbdProps } from './kbd.js';

	let { keys, class: className, ref = $bindable(), ...rest }: KbdProps = $props();
</script>

<!--
	Written on one line, since whitespace in the markup would land inside the keys. The space
	between keys is text, not just a gap, so a screen reader reads "Ctrl K" rather than "CtrlK", and
	copied text keeps it. Svelte drops a bare space in a block, so it's a string.
-->
<!-- eslint-disable svelte/no-useless-mustaches -->
<!-- prettier-ignore -->
<kbd {...rest} bind:this={ref} class={['kbd', className]}>{#each keys as key, index (index)}{#if index > 0}{' '}{/if}<kbd class="key">{#if typeof key === 'string'}{key}{:else}<span aria-hidden="true">{key.label}</span><span data-ui-visually-hidden>{key.name}</span>{/if}</kbd>{/each}</kbd>

<!-- eslint-enable svelte/no-useless-mustaches -->

<style>
	:where(.kbd) {
		font: inherit;
		white-space: nowrap;
	}

	/*
		Sized to the text around it, in a Button or a sentence alike, and drawn in its color, so a
		key reads on any surface without a color of its own.
	*/
	:where(.key) {
		/* Holds a hidden spoken name, so it scrolls with the key rather than with an ancestor. */
		position: relative;
		display: inline-block;
		min-inline-size: 1.5em;
		padding-inline: 0.375em;
		border: var(--ui-border-width) solid color-mix(in oklch, currentColor 40%, transparent);
		border-radius: var(--ui-radius-sm);
		font: inherit;
		font-size: 0.875em;
		padding-block: 0.0625em;
		/* The frame overhangs the line rather than making it, or a Button holding a key, taller. */
		margin-block: calc(-0.0625em - var(--ui-border-width));
		line-height: 1;
		text-align: center;
	}
</style>
