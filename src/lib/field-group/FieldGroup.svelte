<!--
	A group of form fields, laid out in a stack or in wrapping columns, with an optional row of
	actions after them. It has no APG pattern; with a legend it is a fieldset, which has the WAI-ARIA
	group role: https://www.w3.org/TR/wai-aria-1.2/#group, as HTML specifies for a set of form
	controls under one caption: https://html.spec.whatwg.org/multipage/form-elements.html#the-fieldset-element
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { FieldGroupProps } from './field-group.js';

	let {
		children,
		layout = 'stack',
		legend,
		actions,
		class: className,
		ref = $bindable(),
		...rest
	}: FieldGroupProps = $props();
</script>

<!-- A fieldset only with a legend: one without has no name, and is just a box with a role. -->
<svelte:element
	this={legend ? 'fieldset' : 'div'}
	{...rest}
	bind:this={ref}
	class={['field-group', className]}
	data-layout={layout}
>
	{#if legend}
		<legend class="legend">{legend}</legend>
	{/if}
	{@render children()}
	{#if actions}
		<div class="actions">{@render actions()}</div>
	{/if}
</svelte:element>

<style>
	:where(.field-group) {
		display: grid;
		align-items: start;
		gap: var(--ui-space-4);
		/*
			Fills its container even where it would otherwise be sized to its content, as in a flex row:
			auto-fill columns in a group with no width of its own collapse to one.
		*/
		inline-size: 100%;
		/* A fieldset is otherwise as wide as its widest content, and won't shrink into a narrow pane. */
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: none;
	}

	/* A track that can shrink below its content, so a field can shrink into a narrow group. */
	:where(.field-group[data-layout='stack']) {
		grid-template-columns: minmax(0, 1fr);
	}

	/*
		auto-fill keeps a column's width the same however many fields a row holds, so fields line up
		down the rows. A field that spans the row takes grid-column: 1 / -1, which reaches the end of
		the row's empty columns too.
	*/
	:where(.field-group[data-layout='columns']) {
		grid-template-columns: repeat(
			auto-fill,
			minmax(min(var(--ui-field-min-inline-size), 100%), 1fr)
		);
	}

	/* Not a grid item: a fieldset renders its legend outside the grid, over the fields. */
	:where(.legend) {
		margin-block-end: var(--ui-space-3);
		padding: 0;
		color: var(--ui-color-fg);
		font-weight: var(--ui-font-weight-heading);
	}

	:where(.actions) {
		display: flex;
		flex-wrap: wrap;
		grid-column: 1 / -1;
		justify-content: end;
		gap: var(--ui-space-2);
	}
</style>
