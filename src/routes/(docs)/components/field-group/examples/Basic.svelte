<script lang="ts">
	import { Button, FieldGroup, TextArea, TextField } from '@dan-livingston/ui';
</script>

<FieldGroup legend="Contact">
	<TextField label="Name" name="name" />
	<TextField label="Email" name="email" type="email" />
	<TextArea label="Message" name="message" />
	{#snippet actions()}
		<Button>Cancel</Button>
		<Button type="submit">Send</Button>
	{/snippet}
</FieldGroup>
