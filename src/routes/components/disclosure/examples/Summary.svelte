<script lang="ts">
	import { Disclosure } from '@dan-livingston/ui';
</script>

<Disclosure>
	{#snippet summary()}
		<span class="summary">
			<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
				<path d="M2 4h8v7H2zM10 7h3l1 2v2h-4" />
			</svg>
			Shipping
		</span>
	{/snippet}
	<ul>
		<li>Standard: three to five working days</li>
		<li>Express: the next working day</li>
	</ul>
</Disclosure>

<style>
	.summary {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
