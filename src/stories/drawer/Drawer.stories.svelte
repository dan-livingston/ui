<script module lang="ts">
	import { fn } from 'storybook/test';
	import { Button, Drawer } from '#lib';
	import preview from '../../../.storybook/preview';

	const { Story } = preview.meta({
		title: 'Components/Drawer',
		component: Drawer,
		tags: ['autodocs'],
		// Each story's modal makes everything outside it inert, so on the docs page each gets its own frame.
		parameters: { docs: { story: { inline: false, height: '28rem' } } },
		args: {
			heading: filtersHeading,
			children: filtersContent,
			open: true,
			onopenchange: fn()
		},
		argTypes: {
			heading: { control: false },
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			onclose: { control: false },
			onkeydown: { control: false },
			onpointerdown: { control: false },
			onclick: { control: false },
			onopenchange: { control: false },
			open: { control: 'boolean' },
			side: { control: 'select', options: ['start', 'end', 'top', 'bottom'] },
			description: { control: 'text' },
			closeLabel: { control: 'text' }
		}
	});
</script>

{#snippet filtersHeading()}
	Filters
{/snippet}

{#snippet filtersContent()}
	<fieldset>
		<legend>Show</legend>
		<label><input type="checkbox" checked /> Unread</label>
		<label><input type="checkbox" /> Flagged</label>
		<label><input type="checkbox" /> With attachments</label>
	</fieldset>
	<div class="actions">
		<Button>Reset</Button>
		<Button>Apply</Button>
	</div>
{/snippet}

{#snippet longContent()}
	{#each { length: 40 }, folder (folder)}
		<p>Folder {folder + 1}</p>
	{/each}
	<Button>Apply</Button>
{/snippet}

{#snippet arabicHeading()}
	عوامل التصفية
{/snippet}

{#snippet arabicContent()}
	<p>اعرض الرسائل غير المقروءة فقط.</p>
	<div class="actions">
		<Button>إعادة تعيين</Button>
		<Button>تطبيق</Button>
	</div>
{/snippet}

<Story name="Default" />

<Story name="With a description" args={{ description: 'Filters apply to every folder.' }} />

<Story name="With a close button" args={{ closeLabel: 'Close' }} />

<Story name="Start side" args={{ side: 'start', closeLabel: 'Close' }} />

<Story name="Top side" args={{ side: 'top', closeLabel: 'Close' }} />

<Story name="Bottom side" args={{ side: 'bottom', closeLabel: 'Close' }} />

<Story name="Long content" args={{ children: longContent, closeLabel: 'Close' }} />

<Story
	name="Right to left"
	args={{ heading: arabicHeading, children: arabicContent, closeLabel: 'إغلاق' }}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Drawer {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ description: 'Filters apply to every folder.', closeLabel: 'Close' }}>
	{#snippet template(args)}
		<div class="brand">
			<Drawer {...args} />
		</div>
	{/snippet}
</Story>

<Story
	name="Forced dark subtree"
	args={{ description: 'Filters apply to every folder.', closeLabel: 'Close' }}
>
	{#snippet template(args)}
		<div class="forced-dark">
			<Drawer {...args} />
		</div>
	{/snippet}
</Story>

<style>
	/* The themes themselves are in src/stories/themes.css. */
	fieldset {
		display: grid;
		gap: var(--ui-space-2);
		margin: 0;
		border: none;
		padding: 0;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--ui-space-2);
		margin-block-start: var(--ui-space-4);
	}
</style>
