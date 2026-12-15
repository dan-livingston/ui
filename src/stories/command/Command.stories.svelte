<script module lang="ts">
	import { fn } from 'storybook/test';
	import { Command, type CommandEntry, type CommandItem } from '#lib';
	import preview from '../../../.storybook/preview';
	import { timeZones } from '../fruits.js';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file', keywords: ['create'] },
		{ value: 'open-file', label: 'Open file', keywords: ['browse'] },
		{
			type: 'group',
			label: 'Edit',
			items: [
				{ value: 'undo', label: 'Undo' },
				{ value: 'copy', label: 'Copy' },
				{ value: 'paste', label: 'Paste' }
			]
		},
		{
			type: 'group',
			label: 'View',
			items: [
				{ value: 'zoom-in', label: 'Zoom in' },
				{ value: 'zoom-out', label: 'Zoom out' },
				{ value: 'full-screen', label: 'Full screen' }
			]
		}
	];

	const shortcuts: Record<string, string> = {
		'new-file': 'Ctrl+N',
		'open-file': 'Ctrl+O',
		undo: 'Ctrl+Z',
		copy: 'Ctrl+C',
		paste: 'Ctrl+V',
		'zoom-in': 'Ctrl++',
		'zoom-out': 'Ctrl+-',
		'full-screen': 'F11'
	};

	const withDisabled = commands.map((entry) =>
		entry.type === 'group'
			? {
					...entry,
					items: entry.items.map((item) => ({ ...item, disabled: item.value === 'paste' }))
				}
			: entry
	);

	// No "Right to left" story: Command's padding is even on both sides and nothing sits at
	// one end, so only its text alignment flips, which doesn't count as a start/end layout.
	const { Story } = preview.meta({
		title: 'Components/Command',
		component: Command,
		tags: ['autodocs'],
		args: {
			label: 'Command',
			items: commands,
			placeholder: 'Type a command…',
			onselect: fn()
		},
		argTypes: {
			items: { control: false },
			filter: { control: false },
			ref: { control: false },
			class: { control: false },
			item: { control: false },
			empty: { control: false },
			onselect: { control: false }
		}
	});
</script>

<Story name="Default" />

<Story name="With query" args={{ query: 'zoom' }} />

<Story name="Disabled items" args={{ items: withDisabled }} />

<Story name="Many items" args={{ label: 'Time zone', items: timeZones, placeholder: '' }} />

{#snippet shortcut(command: CommandItem)}
	<span class="item">
		{command.label}
		<kbd>{shortcuts[command.value]}</kbd>
	</span>
{/snippet}

<Story name="Custom item" args={{ item: shortcut }} />

{#snippet noMatches(query: string)}
	No command matches “{query}”.
{/snippet}

<Story name="Empty state" args={{ empty: noMatches, query: 'xyz' }} />

<Story name="Themed">
	{#snippet template(args)}
		<div class="brand">
			<Command {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed empty state" args={{ empty: noMatches, query: 'xyz' }}>
	{#snippet template(args)}
		<div class="brand">
			<Command {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree">
	{#snippet template(args)}
		<div class="forced-dark">
			<Command {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.item {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
	}

	kbd {
		color: var(--ui-color-fg-muted);
		font: inherit;
	}
</style>
