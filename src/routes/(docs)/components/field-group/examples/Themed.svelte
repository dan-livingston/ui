<script lang="ts">
	import { Button, FieldGroup, TextField } from '@dan-livingston/ui';
</script>

<div class="roomy">
	<FieldGroup legend="Contact">
		<TextField label="Name" name="name" />
		<TextField label="Email" name="email" type="email" />
		{#snippet actions()}
			<Button type="submit">Send</Button>
		{/snippet}
	</FieldGroup>
</div>

<style>
	.roomy {
		--ui-space-4: 1.5rem;
		--ui-field-min-inline-size: 12rem;
		--ui-font-weight-heading: 700;
	}
</style>
