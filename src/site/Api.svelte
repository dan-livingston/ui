<!--
	The generated API reference of one component folder in src/lib: each component's props, the
	attributes it passes on, and the folder's other exports.
-->
<script lang="ts">
	import { ScrollRegion } from '@dan-livingston/ui';
	import api from 'virtual:docs/api';
	import DocText from './DocText.svelte';

	/** The component's folder in `src/lib`, such as `tabs`. */
	let { module }: { module: string } = $props();

	let reference = $derived(api[module]);
</script>

{#each reference.components as component (component.name)}
	<h3 id="api-{component.propsType.toLowerCase()}"><code>{component.propsType}</code></h3>
	<ScrollRegion class="reference" aria-label="{component.name} props">
		<table class="api-props">
			<thead>
				<tr>
					<th scope="col">Prop</th>
					<th scope="col">Type</th>
					<th scope="col">Default</th>
					<th scope="col">Description</th>
				</tr>
			</thead>
			<tbody>
				{#each component.props as prop (prop.name)}
					<tr>
						<th scope="row">
							<code>{prop.name}</code>
							{#if prop.required}<span class="badge">required</span>{/if}
							{#if prop.bindable}<span class="badge">bindable</span>{/if}
						</th>
						<td><code>{prop.type}</code></td>
						<td>
							{#if prop.default}<code>{prop.default}</code>{:else}<span aria-label="None">
									—
								</span>{/if}
						</td>
						<td>
							{#if prop.doc}<DocText text={prop.doc} />{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</ScrollRegion>
	{#if component.inherited}
		{@const { element, except } = component.inherited}
		<p>
			…and every <code>&lt;{element}&gt;</code> attribute{#if except.length > 0}&#32;except
				{#each except as attribute, index (attribute)}{index > 0
						? index === except.length - 1
							? ' and '
							: ', '
						: ''}<code>{attribute}</code>{/each}{/if}, which go to the {element}.
		</p>
	{/if}
{/each}

{#each reference.exports as exported (exported.name)}
	<h3 id="api-{exported.name.toLowerCase()}"><code>{exported.name}</code></h3>
	<pre class="api-signature"><code>{exported.signature}</code></pre>
	{#if exported.doc}<p><DocText text={exported.doc} /></p>{/if}
{/each}
