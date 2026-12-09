<script lang="ts">
	import { Button, Tooltip, type TooltipTrigger } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<Tooltip text="نسخ إلى الحافظة" side="end">
		{#snippet children(trigger: TooltipTrigger)}
			<Button {...trigger()}>نسخ</Button>
		{/snippet}
	</Tooltip>
</div>
