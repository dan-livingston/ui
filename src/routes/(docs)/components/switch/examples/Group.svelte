<script lang="ts">
	import { Switch } from '@dan-livingston/ui';
</script>

<fieldset>
	<legend>Notifications</legend>
	<Switch label="Email" checked />
	<Switch label="Push" />
	<Switch label="Text message" />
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
