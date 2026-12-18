<!-- The signed-in person's menu: the theme, the layout's direction, and the way back to the docs. -->
<script lang="ts">
	import {
		Avatar,
		isColorSchemeChoice,
		MenuButton,
		type ColorScheme,
		type MenuButtonEntry
	} from '@dan-livingston/ui';
	import { getIssueStore } from './store.svelte.ts';

	interface Props {
		/** The app's color scheme, which the theme items change. */
		colorScheme: ColorScheme;
		rightToLeft: boolean;
		/** The URL of the docs page about the demo. */
		docs: string;
	}

	let { colorScheme, rightToLeft = $bindable(), docs }: Props = $props();

	const store = getIssueStore();

	const items: MenuButtonEntry[] = [
		{
			type: 'radio-group',
			label: 'Theme',
			items: [
				{ value: 'system', label: 'System theme' },
				{ value: 'light', label: 'Light theme' },
				{ value: 'dark', label: 'Dark theme' }
			]
		},
		{ type: 'separator' },
		{ type: 'checkbox', value: 'rtl', label: 'Right to left' },
		{ type: 'separator' },
		{ value: 'docs', label: 'About this demo' }
	];

	let checked = $derived([colorScheme.choice, ...(rightToLeft ? ['rtl'] : [])]);

	function oncheckedchange(next: string[]) {
		rightToLeft = next.includes('rtl');
		const picked = next.find(isColorSchemeChoice);
		if (picked && picked !== colorScheme.choice) colorScheme.choice = picked;
	}

	function onselect(value: string) {
		// A page load, not an in-app link: the docs and the demo don't share their styles.
		if (value === 'docs') location.assign(docs);
	}
</script>

<MenuButton {items} {checked} {oncheckedchange} {onselect}>
	<Avatar class="user-avatar" name={store.personName(store.currentUser)!} />
</MenuButton>

<style>
	/* One line of text high, so the menu's button is as tall as the header's other buttons (#73). */
	:global(.user-avatar) {
		inline-size: 1lh;
	}
</style>
