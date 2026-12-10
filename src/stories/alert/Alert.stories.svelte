<script module lang="ts">
	import { Alert } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Alert',
		component: Alert,
		tags: ['autodocs'],
		args: {
			children: expiry
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet expiry()}
	Your session expires in two minutes.
{/snippet}

{#snippet nothing()}{/snippet}

{#snippet paymentFailed()}
	<strong>Payment failed.</strong> <a href="#billing">Update your card</a> to keep your subscription.
{/snippet}

{#snippet longMessage()}
	We couldn't save your changes because the connection to the server was lost. Your edits are kept
	in this browser, and we'll try again as soon as you're back online. If you close this tab before
	then, the edits will be lost.
{/snippet}

<Story name="Default" />

<Story name="No message" args={{ children: nothing }} />

<Story name="Rich content" args={{ children: paymentFailed }} />

<Story name="Long message" args={{ children: longMessage, style: 'max-inline-size: 24rem' }} />

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			<Alert {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<Alert {...args} />
		</div>
	{/snippet}
</Story>
