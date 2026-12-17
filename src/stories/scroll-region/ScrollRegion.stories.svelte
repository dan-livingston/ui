<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect } from 'storybook/test';
	import { ScrollRegion } from '#lib';
	import preview from '../../../.storybook/preview';

	async function focusRegion({ canvas, userEvent }: StoryContext) {
		const region = await canvas.findByRole('region');
		await userEvent.tab();
		await expect(region).toHaveFocus();
	}

	const moons = [
		'Io',
		'Europa',
		'Ganymede',
		'Callisto',
		'Amalthea',
		'Himalia',
		'Elara',
		'Pasiphae',
		'Sinope',
		'Lysithea',
		'Carme',
		'Ananke'
	];

	const { Story } = preview.meta({
		title: 'Components/ScrollRegion',
		component: ScrollRegion,
		tags: ['autodocs'],
		args: {
			'aria-label': 'Install command',
			style: 'inline-size: 16rem',
			children: command
		},
		argTypes: {
			children: { control: false },
			ref: { control: false },
			class: { control: false }
		}
	});
</script>

{#snippet command()}
	<pre><code>pnpm add @dan-livingston/ui && pnpm add -D @sveltejs/kit svelte vite</code></pre>
{/snippet}

{#snippet shortCommand()}
	<pre><code>pnpm add @dan-livingston/ui</code></pre>
{/snippet}

{#snippet moonList()}
	<ol>
		{#each moons as moon (moon)}
			<li>{moon}</li>
		{/each}
	</ol>
{/snippet}

{#snippet planetTable()}
	<table>
		<thead>
			<tr>
				<th scope="col">Planet</th>
				<th scope="col">Moons</th>
				<th scope="col">Radius (km)</th>
				<th scope="col">Distance from the Sun (million km)</th>
				<th scope="col">Length of day (hours)</th>
				<th scope="col">Orbital period (days)</th>
			</tr>
		</thead>
		<tbody>
			<tr>
				<th scope="row">Mercury</th><td>0</td><td>2440</td><td>57.9</td><td>4222.6</td><td>88</td>
			</tr>
			<tr>
				<th scope="row">Venus</th><td>0</td><td>6052</td><td>108.2</td><td>2802</td><td>224.7</td>
			</tr>
			<tr>
				<th scope="row">Earth</th><td>1</td><td>6371</td><td>149.6</td><td>24</td><td>365.2</td>
			</tr>
			<tr><th scope="row">Mars</th><td>2</td><td>3390</td><td>228</td><td>24.7</td><td>687</td></tr>
		</tbody>
	</table>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusRegion} />

<Story name="Content that fits" args={{ children: shortCommand, style: 'inline-size: 24rem' }} />

<Story name="Unnamed" args={{ 'aria-label': undefined }} />

<Story
	name="Block size"
	args={{ 'aria-label': 'Moons of Jupiter', children: moonList, style: 'max-block-size: 10rem' }}
/>

<Story name="Wide table" args={{ 'aria-label': 'Inner planets', children: planetTable }} />

<Story name="Themed" play={focusRegion}>
	{#snippet template(args)}
		<div class="brand">
			<ScrollRegion {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" play={focusRegion}>
	{#snippet template(args)}
		<div class="forced-dark">
			<ScrollRegion {...args} />
		</div>
	{/snippet}
</Story>
