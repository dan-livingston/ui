<script lang="ts">
	import { TextField } from '@dan-livingston/ui';

	let name = $state('Ada Lovelace');
</script>

<TextField label="Name" bind:value={name} autocomplete="name" />
<p>Hello, {name || 'stranger'}.</p>
