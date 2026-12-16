<!--
	A picture or initials standing for a person or thing. The APG has no avatar pattern; it is an
	image, with the WAI-ARIA img role: https://www.w3.org/TR/wai-aria-1.2/#img. The role sits on the
	element around picture and initials, so the avatar keeps one name whichever shows, and an `<img>`
	that fails to load is never announced by its file name.
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { initialsOf, type AvatarProps } from './avatar.js';

	let {
		name,
		src,
		initials,
		decorative = false,
		class: className,
		ref = $bindable(),
		...rest
	}: AvatarProps = $props();

	// The sources that failed and loaded, rather than flags, so a new `src` gets its own try.
	let failedSrc = $state<string>();
	let loadedSrc = $state<string>();
	const showsImage = $derived(!!src && src !== failedSrc);
	const text = $derived(initials ?? initialsOf(name));
	// Gone once the picture loads, so they can't show through a picture with transparency.
	const showsInitials = $derived(text !== '' && !(showsImage && src === loadedSrc));
	// An image with no name is an error to a screen reader; one whose name hasn't loaded yet shows
	// nothing to read, so it hides as a decorative one does.
	const hidden = $derived(
		decorative || (name.trim() === '' && rest['aria-labelledby'] === undefined)
	);
</script>

<span
	{...rest}
	bind:this={ref}
	class={['avatar', className]}
	role={hidden ? undefined : 'img'}
	aria-label={hidden ? undefined : name}
	aria-hidden={hidden ? 'true' : undefined}
>
	{#if showsInitials}
		<span class="initials">{text}</span>
	{/if}
	{#if showsImage}
		<!-- Svelte replays a load or error the browser fired before hydrating. -->
		<img
			class="image"
			{src}
			alt=""
			onload={() => (loadedSrc = src)}
			onerror={() => (failedSrc = src)}
		/>
	{/if}
</span>

<style>
	:where(.avatar) {
		display: inline-grid;
		place-items: center;
		inline-size: 2.5rem;
		aspect-ratio: 1;
		overflow: hidden;
		/* Sizes the initials to the avatar, whatever size a consumer gives it. */
		container-type: inline-size;
		vertical-align: middle;
		border-radius: 50%;
		background: color-mix(in oklch, var(--ui-color-accent) 15%, var(--ui-color-bg));
		color: var(--ui-color-fg);

		/* Forced colors drop the background, which alone shows the avatar's shape. */
		@media (forced-colors: active) {
			outline: var(--ui-border-width) solid CanvasText;
			outline-offset: calc(-1 * var(--ui-border-width));
		}
	}

	:where(.initials, .image) {
		grid-area: 1 / 1;
	}

	:where(.initials) {
		font-size: 40cqi;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
	}

	:where(.image) {
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
	}
</style>
