<script lang="ts">
	import { ToggleGroup, type ToggleGroupItem } from '@dan-livingston/ui';

	const textStyles = [
		{ value: 'bold', label: 'Bold' },
		{ value: 'italic', label: 'Italic' },
		{ value: 'underline', label: 'Underline' }
	];

	const icons: Record<string, string> = {
		bold: 'M5 3h4a2.5 2.5 0 0 1 0 5H5zM5 8h5a2.5 2.5 0 0 1 0 5H5z',
		italic: 'M7 3h5M4 13h5M10 3 6 13',
		underline: 'M4 3v4a4 4 0 0 0 8 0V3M3 14h10'
	};
</script>

<ToggleGroup label="Text style" items={textStyles} multiple>
	{#snippet item(textStyle: ToggleGroupItem)}
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d={icons[textStyle.value]} />
		</svg>
	{/snippet}
</ToggleGroup>

<style>
	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>
