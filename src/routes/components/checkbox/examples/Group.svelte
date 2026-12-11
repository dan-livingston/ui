<script lang="ts">
	import { Checkbox } from '@dan-livingston/ui';
</script>

<fieldset>
	<legend>Notify me about</legend>
	<Checkbox label="Comments" name="notify" value="comments" checked />
	<Checkbox label="Mentions" name="notify" value="mentions" checked />
	<Checkbox label="New followers" name="notify" value="followers" />
</fieldset>

<style>
	fieldset {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-2);
		margin: 0;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}
</style>
