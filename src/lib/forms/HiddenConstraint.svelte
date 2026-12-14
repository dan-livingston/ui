<!--
	The visually hidden input that carries `required` for a control whose own element can't, such as
	Select's button or Listbox's list: the form won't submit while it's empty. It submits nothing.
	Focus a script gives it, such as to the form's first invalid field, goes on to the control, and
	its `invalid` event hands the browser's message to the control to show as its error.
-->
<script lang="ts">
	import './hidden-constraint.css';
	import { restoreOnReset } from './form-reset.js';
	import { takeInvalid, type HiddenConstraintProps } from './hidden-constraint.js';

	let { value, form, disabled, focus, onmessage }: HiddenConstraintProps = $props();

	// A reset puts the input back to the value it rendered with, which needn't be the control's now.
	const restore = restoreOnReset<HTMLInputElement>((input) => {
		input.value = value;
	});
</script>

<input
	data-ui-hidden-constraint
	tabindex="-1"
	aria-hidden="true"
	autocomplete="off"
	required
	{form}
	{disabled}
	{value}
	onfocus={focus}
	oninvalid={(event) => onmessage(takeInvalid(event, focus))}
	{@attach restore}
/>
