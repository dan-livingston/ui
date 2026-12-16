<script lang="ts">
	import { Sidebar } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<Sidebar aria-label="البريد" closeLabel="إغلاق">
		{#snippet toggle()}
			القائمة
		{/snippet}
		<ul class="links">
			<li><a href="https://example.com/inbox" aria-current="page">البريد الوارد</a></li>
			<li><a href="https://example.com/sent">المرسل</a></li>
			<li><a href="https://example.com/archive">الأرشيف</a></li>
		</ul>
	</Sidebar>
</div>

<style>
	.links {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	[aria-current='page'] {
		font-weight: 600;
	}
</style>
