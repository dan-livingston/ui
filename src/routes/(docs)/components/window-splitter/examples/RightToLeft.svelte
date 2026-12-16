<script lang="ts">
	import { WindowSplitter } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<WindowSplitter
		label="المجلدات"
		value={30}
		style="block-size: 10rem; border: var(--ui-border-width) solid var(--ui-color-border)"
	>
		{#snippet primary()}
			<ul class="folders">
				<li>البريد الوارد</li>
				<li>المسودات</li>
				<li>المرسلة</li>
			</ul>
		{/snippet}
		{#snippet secondary()}
			<p class="message">غداء يوم الجمعة؟ يفتح المطعم الجديد عند النهر ظهرًا.</p>
		{/snippet}
	</WindowSplitter>
</div>

<style>
	.folders,
	.message {
		margin: 0;
		padding: var(--ui-space-3);
	}

	.folders {
		padding-inline-start: var(--ui-space-8);
	}
</style>
