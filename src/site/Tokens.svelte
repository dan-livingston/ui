<!-- The generated reference of the design tokens of one kind. -->
<script lang="ts">
	import { ScrollRegion } from '@dan-livingston/ui';
	import groups from 'virtual:docs/tokens';
	import type { TokenKind } from './vite/tokens.ts';

	let { kind, label }: { kind: TokenKind; label: string } = $props();

	let tokens = $derived(groups.find((group) => group.kind === kind)?.tokens ?? []);
</script>

<ScrollRegion class="reference" aria-label={label}>
	<table class="tokens">
		<thead>
			<tr>
				<th scope="col">Token</th>
				{#if kind === 'color'}
					<th scope="col">Light</th>
					<th scope="col">Dark</th>
				{:else}
					<th scope="col">Value</th>
				{/if}
			</tr>
		</thead>
		<tbody>
			{#each tokens as token (token.name)}
				<tr id={token.name.slice(2)}>
					<th scope="row"><code>{token.name}</code></th>
					{#if kind === 'color'}
						{#each ['light', 'dark'] as const as scheme (scheme)}
							<td>
								<!-- Painted with the token under a forced scheme, so the swatch is always right. -->
								<span
									class="swatch"
									style:color-scheme={scheme}
									style:background="var({token.name})"
								></span>
								<code>{token[scheme] ?? token.value}</code>
							</td>
						{/each}
					{:else}
						<td><code>{token.value}</code></td>
					{/if}
				</tr>
			{/each}
		</tbody>
	</table>
</ScrollRegion>
