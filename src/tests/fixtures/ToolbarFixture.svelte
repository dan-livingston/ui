<!--
	A text-formatting toolbar of Bold, Italic and Underline toggle buttons, with more controls
	switched on by flags, so a server render driven from the browser, where props must be
	serializable, can still cover them. `copies` renders several side by side.
-->
<script lang="ts">
	import { Button, Select, Slider, Toolbar, type ToolbarProps } from '#lib';

	type Flags = {
		/** Leaves out Italic, to remove a control after rendering. */
		withoutItalic?: boolean;
		italicDisabled?: boolean;
		boldDisabled?: boolean;
		/** Hides Bold with CSS alone. */
		boldHidden?: boolean;
		/** A Ruler checkbox after Underline. */
		withCheckbox?: boolean;
		/** A disabled Strikethrough button after Italic. */
		withDisabled?: boolean;
		/**
		 * Controls the arrow keys can't reach: one hidden, one hidden by CSS, one aria-hidden, one in a
		 * popover and one its author took out of the tab order.
		 */
		withUnreachable?: boolean;
		/** A Help link after Underline. */
		withLink?: boolean;
		/** A Font select after Underline. */
		withSelect?: boolean;
		/** A Size slider after Underline. */
		withSlider?: boolean;
		sliderDisabled?: boolean;
		/** A custom Zoom button after Underline, focusable through `tabindex` alone. */
		withCustom?: boolean;
		/** Drops the custom button's `tabindex`, so it can no longer take focus. */
		customUnfocusable?: boolean;
		/** A Find text field, last. */
		withField?: boolean;
		/** A Notes text area, last. */
		withTextarea?: boolean;
		/** A native Zoom level select, last. */
		withNativeSelect?: boolean;
		/** An editable Caption region, last. */
		withEditable?: boolean;
		/** Left and Right alignment radio buttons, last, Right checked. */
		withRadios?: boolean;
		copies?: number;
	};

	let {
		withoutItalic = false,
		italicDisabled = false,
		boldDisabled = false,
		boldHidden = false,
		withCheckbox = false,
		withDisabled = false,
		withUnreachable = false,
		withLink = false,
		withSelect = false,
		withSlider = false,
		sliderDisabled = false,
		withCustom = false,
		customUnfocusable = false,
		withField = false,
		withTextarea = false,
		withRadios = false,
		withNativeSelect = false,
		withEditable = false,
		copies = 1,
		...props
	}: Omit<ToolbarProps, 'children'> & Flags = $props();

	const fonts = [
		{ value: 'serif', label: 'Serif' },
		{ value: 'sans', label: 'Sans' }
	];
</script>

{#each { length: copies }, copy (copy)}
	<Toolbar {...props}>
		<Button
			pressed={false}
			disabled={boldDisabled}
			style={boldHidden ? 'display: none' : undefined}
		>
			Bold
		</Button>
		{#if !withoutItalic}
			<Button pressed={false} disabled={italicDisabled}>Italic</Button>
		{/if}
		{#if withDisabled}
			<Button disabled>Strikethrough</Button>
		{/if}
		{#if withUnreachable}
			<button type="button" hidden>Hidden</button>
			<button type="button" style="display: none">Hidden by CSS</button>
			<button type="button" tabindex="-1">Programmatic</button>
			<span aria-hidden="true"><button type="button">Decorative</button></span>
			<div popover="manual"><button type="button">In popover</button></div>
		{/if}
		<Button pressed={false}>Underline</Button>
		{#if withCheckbox}
			<input type="checkbox" aria-label="Ruler" />
		{/if}
		{#if withCustom}
			<span role="button" tabindex={customUnfocusable ? undefined : 0}>Zoom</span>
		{/if}
		{#if withLink}
			<a href="#help">Help</a>
		{/if}
		{#if withSelect}
			<Select label="Font" options={fonts} value="serif" />
		{/if}
		{#if withSlider}
			<Slider label="Size" value={12} min={8} max={32} disabled={sliderDisabled} />
		{/if}
		{#if withField}
			<input aria-label="Find" />
		{/if}
		{#if withTextarea}
			<textarea aria-label="Notes"></textarea>
		{/if}
		{#if withNativeSelect}
			<select aria-label="Zoom level">
				<option>100%</option>
				<option>200%</option>
			</select>
		{/if}
		{#if withEditable}
			<div role="textbox" aria-label="Caption" contenteditable="true">Moon</div>
		{/if}
		{#if withRadios}
			<input type="radio" name="align" aria-label="Left" />
			<input type="radio" name="align" aria-label="Right" checked />
		{/if}
	</Toolbar>
{/each}
