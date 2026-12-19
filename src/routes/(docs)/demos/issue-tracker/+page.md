---
section: Demos
---

<script>
	import { resolve } from '$app/paths';
	import { repository } from '../../../../site/pages.ts';

	const app = resolve('/(demos)/demos/issue-tracker/app');
	const source = `${repository}/tree/main/src/demos/issue-tracker`;
</script>

# Issue tracker

Pinecone, a small issue tracker, built from the library's components to show how they work together in a whole app.

<!-- A page load, not an in-app link: the docs and the demo don't share their styles. -->
<p><a href={app} data-sveltekit-reload>Open the issue tracker</a> · <a href={source}>View its source on GitHub</a></p>

## What it does

- Browse issues by project, filter them by status, priority and assignee, search them, sort the table by any column and page through it.
- Open an issue beside the list, or over it on narrow screens, and change its status, priority, assignee, due date and labels, edit its description and add comments, in which code fenced with three backticks shows in a block with a copy button.
- Create issues, mark them done, and delete them one at a time or a page's selection at once.
- Press Control+K, or ⌘K on a Mac, to jump to any issue or run any action.
- Switch between the light, dark and system themes, and lay the app out right to left, from the account menu.

The issues live in memory, so a reload starts them over. Everything the list shows, and the issue that's open, lives in the URL, so links, reloads and the back button keep the view.

## Components it uses

| Part                 | Components                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App shell            | [Sidebar](../../components/sidebar/+page.md), [NavList](../../components/nav-list/+page.md), [SearchField](../../components/search-field/+page.md), [Button](../../components/button/+page.md), [Kbd](../../components/kbd/+page.md), [MenuButton](../../components/menu-button/+page.md), [Avatar](../../components/avatar/+page.md)                                                                                                                 |
| Command palette      | [Dialog](../../components/dialog/+page.md), [Command](../../components/command/+page.md)                                                                                                                                                                                                                                                                                                                                                              |
| Issue list           | [Breadcrumb](../../components/breadcrumb/+page.md), [Badge](../../components/badge/+page.md), [Toolbar](../../components/toolbar/+page.md), [Select](../../components/select/+page.md), [Table](../../components/table/+page.md), [Pagination](../../components/pagination/+page.md)                                                                                                                                                                  |
| Issue details        | [WindowSplitter](../../components/window-splitter/+page.md), [Drawer](../../components/drawer/+page.md), [Combobox](../../components/combobox/+page.md), [DatePicker](../../components/date-picker/+page.md), [FieldGroup](../../components/field-group/+page.md), [TextArea](../../components/text-area/+page.md), [Tabs](../../components/tabs/+page.md), [Feed](../../components/feed/+page.md), [CodeBlock](../../components/code-block/+page.md) |
| New issue            | [Dialog](../../components/dialog/+page.md), [FieldGroup](../../components/field-group/+page.md), [TextField](../../components/text-field/+page.md), [TextArea](../../components/text-area/+page.md), [Select](../../components/select/+page.md), [Combobox](../../components/combobox/+page.md)                                                                                                                                                       |
| Deleting and notices | [AlertDialog](../../components/alert-dialog/+page.md), [Toast](../../components/toast/+page.md)                                                                                                                                                                                                                                                                                                                                                       |

## Gaps it found

Building the demo turned up what the components couldn't do. Each is an issue, fixed in the component with the demo simplified alongside, unless marked still open:

- **Avatar** stretched out of its circle in a flex row, and only a class could resize it, so the comments pinned theirs with `flex: none; align-self: start`, and the account menu sized its own to a line of text, which left the initials about 10px. It now keeps its circle in any row, takes its size from `--avatar-size`, and keeps its initials at least 0.75rem wherever they fit ([#73](https://github.com/dan-livingston/ui/issues/73)).
- **Badge** didn't exist, so the list showed each issue's status and priority as plain text, and nothing marked work in progress or done, or an urgent or high priority. A Badge now shows each one, and its `variant` tones in-progress work with the accent, done work as a success, and urgent and high priorities as danger and warning ([#91](https://github.com/dan-livingston/ui/issues/91)).
- **Button** had one look, so nothing marked New issue, Create issue, Save description and Comment as the main actions, or the Delete buttons as ones that destroy something. Its `variant` now fills a `primary` button with the accent and a `danger` one with the danger color ([#69](https://github.com/dan-livingston/ui/issues/69)).
- **Color scheme** had no support in the library, so the theme choice in the account menu and the command palette used the docs site's own module, with a script in the site's `app.html` that applied the saved scheme before the first paint, kept in step with it by hand. `createColorScheme` now holds, saves and restores the choice, and `colorSchemeScript` applies it before the first paint, as [Theming](../../theming/+page.md#let-people-choose) shows ([#82](https://github.com/dan-livingston/ui/issues/82)).
- **Combobox** picked one value, so an issue's labels were checkbox items in a MenuButton. It now has a `multiple` mode, which picks them ([#59](https://github.com/dan-livingston/ui/issues/59)).
- **Fields** were as wide as their content and never narrower than `--ui-field-min-inline-size`, so the issue's fields overflowed their columns and drew over each other, the New issue dialog scrolled sideways, and the description and the command palette's search each needed a width of their own. Every field now fills the width it's given, and shrinks into a narrower one ([#70](https://github.com/dan-livingston/ui/issues/70)).
- **Feed** reads an article's description from the element its `ids.description` marks, so pointing it at a comment holding a CodeBlock put the copy button's name into the description. The comments describe themselves with a hidden copy of their text and code instead; this one is still open ([#100](https://github.com/dan-livingston/ui/issues/100)).
- **FieldGroup** didn't exist, so the issue's details and the New issue form each laid out their fields in a grid of their own, with their own fixes for a field spanning a row and for the buttons under them. FieldGroup now lays them out, in columns that wrap, with a row of actions after them ([#71](https://github.com/dan-livingston/ui/issues/71)).
- **Kbd** didn't exist, so the Commands button announced its shortcut through `aria-keyshortcuts` alone, and nothing on screen showed it. Kbd now shows Ctrl K, or ⌘ K on Apple platforms, inside the button ([#68](https://github.com/dan-livingston/ui/issues/68)).
- **NavList** didn't exist, so the sidebar built its own lists of links, worked out `aria-current` link by link, and styled the links, their hover, the current view, the counts beside them and the Projects heading itself. NavList now lists them in sections under their headings, marks the link matching `current`, shows each count through its `trailing` snippet, and keeps the current view visible in forced colors ([#81](https://github.com/dan-livingston/ui/issues/81)).
- **SearchField** always showed its label, so the header's search took a row's height for a "Search issues" label that its place and search icon already made plain. Its `labelHidden` now hides the label from sight while it still names the field ([#67](https://github.com/dan-livingston/ui/issues/67)).
- **Toast** left its toasts to whoever rendered it, so the app kept its own list, made up an id for each toast and pushed to it through a `notify` function that only `App.svelte` could reach, and every toast looked the same. `createToaster` now holds the toasts for any part of an app to show, and a toast's `variant` marks Created and Marked done as successes ([#89](https://github.com/dan-livingston/ui/issues/89)).
