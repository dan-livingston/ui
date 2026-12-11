<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Switch } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusSwitch({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('switch')).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Switch',
		component: Switch,
		tags: ['autodocs'],
		args: {
			label: 'Wi-Fi',
			onchange: fn()
		},
		argTypes: {
			ref: { control: false },
			class: { control: false },
			onchange: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="Checked" args={{ checked: true }} />

<Story name="Focused" play={focusSwitch} />

<Story name="Disabled" args={{ disabled: true }} />

<Story name="Disabled and checked" args={{ disabled: true, checked: true }} />

<Story
	name="With description and error"
	args={{ description: 'Uses more battery.', error: 'Turn on Wi-Fi to sync your photos.' }}
/>

<Story
	name="Long label"
	args={{
		label: 'Download updates over mobile data when no Wi-Fi network is in range',
		style: 'max-inline-size: 16rem'
	}}
/>

<Story name="Right to left" args={{ label: 'واي فاي', checked: true }}>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Switch {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ checked: true }} play={focusSwitch}>
	{#snippet template(args)}
		<div class="brand">
			<Switch {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ checked: true }} play={focusSwitch}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Switch {...args} />
		</div>
	{/snippet}
</Story>
