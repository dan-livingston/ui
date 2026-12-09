<script lang="ts">
	import { Disclosure } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Disclosure open>
		{#snippet summary()}
			Shipping
		{/snippet}
		Orders ship within two working days, and arrive three to five days later.
	</Disclosure>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
	}
</style>
