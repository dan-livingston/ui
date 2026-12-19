<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, spyOn } from 'storybook/test';
	import { CodeBlock } from '#lib';
	import preview from '../../../.storybook/preview';

	/** Copies the first block's code with the clipboard stubbed, so the message shows in any browser. */
	async function copy({ canvas, userEvent }: StoryContext) {
		spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		const [button] = canvas.getAllByRole('button');
		await userEvent.click(button);
		await expect(canvas.getAllByRole('status')[0]).not.toBeEmptyDOMElement();
		await expect(canvas.getByRole('tooltip')).toBeVisible();
	}

	async function focusCopy({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		await expect(canvas.getByRole('button')).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/CodeBlock',
		component: CodeBlock,
		tags: ['autodocs'],
		args: {
			code: "import { CodeBlock } from '@dan-livingston/ui';",
			copyLabel: 'Copy code',
			copiedMessage: 'Copied',
			copyFailedMessage: 'Copy failed'
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});

	const longCode = `export function formatRelativeTime(timestamp: string, now: string, locale = 'en'): string {
	const seconds = Math.round((Date.parse(timestamp) - Date.parse(now)) / 1000);
	const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'long' });
	for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]] as const) {
		if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
	}
	return format.format(seconds, 'second');
}`;
</script>

{#snippet highlighted()}
	<pre><code
			><span class="keyword">import</span> &lbrace; CodeBlock &rbrace; <span class="keyword"
				>from</span
			> <span class="string">'@dan-livingston/ui'</span>;</code
		></pre>
{/snippet}

<Story name="Default" />

<Story name="With title" args={{ title: 'App.svelte', copyLabel: 'Copy code of App.svelte' }} />

<Story name="Highlighted" args={{ children: highlighted }} />

<Story name="Without copy button" args={{ copyLabel: undefined }} />

<Story name="Copied" play={copy} />

<Story name="Focused" play={focusCopy} />

<Story name="Long code" args={{ code: longCode, title: 'relative-time.ts' }}>
	{#snippet template(args)}
		<div class="narrow"><CodeBlock {...args} /></div>
	{/snippet}
</Story>

<Story
	name="Right to left"
	args={{
		title: 'التثبيت',
		code: 'pnpm add @dan-livingston/ui',
		copyLabel: 'نسخ الشيفرة',
		copiedMessage: 'تم النسخ'
	}}
	play={copy}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<CodeBlock {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ title: 'App.svelte', children: highlighted }} play={copy}>
	{#snippet template(args)}
		<div class="brand">
			<CodeBlock {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ title: 'App.svelte', children: highlighted }} play={copy}>
	{#snippet template(args)}
		<div class="forced-dark">
			<CodeBlock {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.narrow {
		max-inline-size: 24rem;
	}

	.keyword {
		color: var(--ui-color-accent);
	}

	.string {
		color: var(--ui-color-danger);
	}
</style>
