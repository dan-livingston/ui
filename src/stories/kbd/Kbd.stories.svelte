<script module lang="ts">
	import { Button, Kbd, type KbdProps } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Kbd',
		component: Kbd,
		tags: ['autodocs'],
		args: { keys: ['Ctrl', 'K'] },
		argTypes: {
			keys: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet sentence(args: KbdProps)}
	<p class="text">Press <Kbd {...args} /> to open the command palette.</p>
{/snippet}

{#snippet buttons(args: KbdProps)}
	<div class="row">
		<Button aria-keyshortcuts="Control+K">Commands <Kbd {...args} aria-hidden="true" /></Button>
		<Button pressed aria-keyshortcuts="Control+B">
			Bold <Kbd keys={['Ctrl', 'B']} aria-hidden="true" />
		</Button>
	</div>
{/snippet}

<Story name="Default" template={sentence} />

<Story name="In a button" template={buttons} />

<Story
	name="Spoken name"
	args={{ keys: [{ label: '⌘', name: 'Command' }, 'K'] }}
	template={sentence}
/>

<Story
	name="Long combination"
	args={{ keys: ['Ctrl', 'Alt', 'Shift', 'Delete'] }}
	template={sentence}
/>

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			{@render sentence(args)}
			{@render buttons(args)}
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			{@render sentence(args)}
			{@render buttons(args)}
		</div>
	{/snippet}
</Story>

<style>
	.text {
		margin: 0;
		color: var(--ui-color-fg);
	}

	.row {
		display: flex;
		gap: var(--ui-space-2);
	}

	.brand,
	.forced-dark {
		display: grid;
		gap: var(--ui-space-3);
	}
</style>
