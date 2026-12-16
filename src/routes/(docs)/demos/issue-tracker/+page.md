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
- Open an issue beside the list, or over it on narrow screens, and change its status, priority, assignee, due date and labels, edit its description and add comments.
- Create issues, mark them done, and delete them one at a time or a page's selection at once.
- Press Control+K, or ⌘K on a Mac, to jump to any issue or run any action.
- Switch between the light, dark and system themes, and lay the app out right to left, from the account menu.

The issues live in memory, so a reload starts them over. Everything the list shows, and the issue that's open, lives in the URL, so links, reloads and the back button keep the view.

## Components it uses

| Part                 | Components                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App shell            | [Sidebar](../../components/sidebar/+page.md), [SearchField](../../components/search-field/+page.md), [Button](../../components/button/+page.md), [MenuButton](../../components/menu-button/+page.md), [Avatar](../../components/avatar/+page.md)                                                                                              |
| Command palette      | [Dialog](../../components/dialog/+page.md), [Command](../../components/command/+page.md)                                                                                                                                                                                                                                                      |
| Issue list           | [Breadcrumb](../../components/breadcrumb/+page.md), [Toolbar](../../components/toolbar/+page.md), [Select](../../components/select/+page.md), [Checkbox](../../components/checkbox/+page.md), [Table](../../components/table/+page.md), [Pagination](../../components/pagination/+page.md)                                                    |
| Issue details        | [WindowSplitter](../../components/window-splitter/+page.md), [Drawer](../../components/drawer/+page.md), [Combobox](../../components/combobox/+page.md), [DatePicker](../../components/date-picker/+page.md), [TextArea](../../components/text-area/+page.md), [Tabs](../../components/tabs/+page.md), [Feed](../../components/feed/+page.md) |
| New issue            | [Dialog](../../components/dialog/+page.md), [TextField](../../components/text-field/+page.md), [TextArea](../../components/text-area/+page.md), [Select](../../components/select/+page.md), [Combobox](../../components/combobox/+page.md)                                                                                                    |
| Deleting and notices | [AlertDialog](../../components/alert-dialog/+page.md), [Toast](../../components/toast/+page.md)                                                                                                                                                                                                                                               |

## Gaps it found

Building the demo turned up what the components can't do yet. Each is an issue, to be fixed in the component, and the demo simplified with it:

- **Table** has no row selection, and its column headers take only text, so the "select this page" checkbox sits in a toolbar above the table rather than in its header ([#57](https://github.com/dan-livingston/ui/issues/57)).
- **Table** doesn't scroll sideways when it's wider than its container, so the demo wraps it in a focusable region that a keyboard can scroll on narrow screens ([#58](https://github.com/dan-livingston/ui/issues/58)).
- **Combobox** picks one value, so an issue's labels are checkbox items in a MenuButton ([#59](https://github.com/dan-livingston/ui/issues/59)).
- **Checkbox** always shows its label, so each row's checkbox is labelled with the issue's id, which then doubles as the id column ([#60](https://github.com/dan-livingston/ui/issues/60)).
