<script lang="ts">
	import { Button, Toolbar } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Toolbar label="Formatting">
		<Button pressed={true}>Bold</Button>
		<Button pressed={false}>Italic</Button>
		<Button pressed={false}>Underline</Button>
	</Toolbar>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(70% 0.05 165), oklch(50% 0.05 165));
		--ui-radius-md: 12px;
	}
</style>
