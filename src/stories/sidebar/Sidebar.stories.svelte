<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { Sidebar } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusToggle({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('button', { name: 'Menu' })).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/Sidebar',
		component: Sidebar,
		tags: ['autodocs'],
		// An open drawer covers the viewport, so on the docs page each story gets its own frame.
		parameters: { docs: { story: { inline: false, height: '28rem' } } },
		// Narrower than the breakpoint, where the sidebar collapses into its drawer.
		globals: { viewport: { value: 'mobile2' } },
		args: {
			toggle: menu,
			children: folders,
			'aria-label': 'Mail',
			onopenchange: fn()
		},
		argTypes: {
			toggle: { control: false },
			children: { control: false },
			ref: { control: false },
			class: { control: false },
			ontoggle: { control: false },
			onopenchange: { control: false },
			open: { control: 'boolean' },
			landmark: { control: 'inline-radio', options: ['navigation', 'complementary'] },
			closeLabel: { control: 'text' }
		}
	});
</script>

{#snippet menu()}
	Menu
{/snippet}

{#snippet folders()}
	<ul class="links">
		<li><a href="#inbox" aria-current="page">Inbox</a></li>
		<li><a href="#drafts">Drafts</a></li>
		<li><a href="#sent">Sent</a></li>
		<li><a href="#archive">Archive</a></li>
	</ul>
{/snippet}

{#snippet manyFolders()}
	<ul class="links">
		{#each { length: 40 }, folder (folder)}
			<li><a href="#folder-{folder + 1}">Project folder with a long name {folder + 1}</a></li>
		{/each}
	</ul>
{/snippet}

{#snippet related()}
	<h2 class="heading">Related articles</h2>
	<ul class="links">
		<li><a href="#tokens">Design tokens</a></li>
		<li><a href="#theming">Theming a subtree</a></li>
	</ul>
{/snippet}

{#snippet arabicMenu()}
	القائمة
{/snippet}

{#snippet arabicFolders()}
	<ul class="links">
		<li><a href="#inbox" aria-current="page">البريد الوارد</a></li>
		<li><a href="#sent">المرسل</a></li>
		<li><a href="#archive">الأرشيف</a></li>
	</ul>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusToggle} />

<Story name="Open" args={{ open: true }} />

<Story name="With a close button" args={{ open: true, closeLabel: 'Close' }} />

<Story
	name="Complementary"
	args={{ open: true, landmark: 'complementary', children: related, 'aria-label': 'Related' }}
/>

<Story name="Wide screen" globals={{ viewport: { value: 'desktop' } }} />

<Story name="Many links" args={{ open: true, closeLabel: 'Close', children: manyFolders }} />

<Story
	name="Right to left"
	args={{
		open: true,
		closeLabel: 'إغلاق',
		toggle: arabicMenu,
		children: arabicFolders,
		'aria-label': 'البريد'
	}}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<Sidebar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ open: true, closeLabel: 'Close' }}>
	{#snippet template(args)}
		<div class="brand">
			<Sidebar {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ open: true, closeLabel: 'Close' }}>
	{#snippet template(args)}
		<div class="forced-dark">
			<Sidebar {...args} />
		</div>
	{/snippet}
</Story>

<style>
	/* The themes themselves are in src/stories/themes.css. */
	.links {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.links a {
		color: var(--ui-color-fg);
	}

	.links a[aria-current='page'] {
		font-weight: 600;
	}

	.heading {
		margin-block: 0 var(--ui-space-2);
		font-size: var(--ui-font-size-heading);
	}
</style>
