<script lang="ts">
	import { Button, FieldGroup, TextField } from '@dan-livingston/ui';
</script>

<div dir="rtl" lang="ar">
	<FieldGroup legend="اتصل بنا" layout="columns">
		<TextField label="الاسم" name="name" />
		<TextField label="البريد الإلكتروني" name="email" type="email" />
		{#snippet actions()}
			<Button>إلغاء</Button>
			<Button type="submit">إرسال</Button>
		{/snippet}
	</FieldGroup>
</div>
