---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as labelHidden from './examples/LabelHidden.svelte?example';
	import * as noClearButton from './examples/NoClearButton.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as search from './examples/Search.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as value from './examples/Value.svelte?example';
</script>

# SearchField

A labelled field the user types a search into, which Escape or its clear button empties.

<Example example={basic} label="Basic example" />

## Import

```js
import { SearchField } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

Bind `value` to follow the search as the user types, or set it to start the field filled in; it's empty unless you do. `onchange` receives the new text each time it changes, keystroke by keystroke, and an empty string when the user clears the field. Filter what's on the page as the user types, as here, when that's quick.

<Example example={value} label="Value example" />

### Searching on Enter

`onsearch` receives the text when the user presses Enter, for a search that's too slow or costly to run on every keystroke. In a form, Enter submits the form too. Put a search that covers the whole site or page in a [`<search>` element](https://developer.mozilla.org/docs/Web/HTML/Element/search), or a form with `role="search"`, so screen reader users can jump to it as a landmark. A phone's keyboard labels the Enter key Search, as it does for a native search input; set `enterkeyhint` to label it otherwise.

<Example example={search} label="Searching on Enter example" />

### Clear button

`clearLabel` names the button that clears the field, shown at its end while it holds text. The button holds only an icon, so the label is its accessible name. Without `clearLabel` there's no button: Escape still clears the field from the keyboard, but mouse and touch users can only delete the text, so leave it out only where clearing doesn't matter.

<Example example={noClearButton} label="Without a clear button example" />

### Hidden label

Set `labelHidden` to show only the field, where its place and search icon already say what it searches, such as a search across an app in its header. The label stays in the page, out of sight, so screen readers still announce it as the field's name: make it say what's searched, as in "Search issues", rather than just "Search". A description or error still shows.

<Example example={labelHidden} label="Hidden label example" />

### Disabled and read-only

A disabled field can't be edited or cleared, is left out of the tab order, and submits nothing. A read-only one, with the native `readonly` attribute, can't be edited or cleared either, but takes focus and still submits.

<Example example={disabled} label="Disabled and read-only example" />

### Right to left

In right-to-left text the label, description and text start at the right, the search icon sits at the right and the clear button at the left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a search field. SearchField is a text input with the [`searchbox` role](https://www.w3.org/TR/wai-aria-1.2/#searchbox). Its label names it and clicking the label focuses it, even with `labelHidden`, which hides it only from sight, and its description and error describe it. The search icon is decorative and hidden from assistive technology. A placeholder isn't a label: screen readers may not read it, and it disappears as the user types, so put anything the user needs in `label` or `description`.

The clear button is left out of the tab order, as a native search input's is, since Escape does the same from the field; screen readers still reach it. Escape that clears the field goes no further, so a popover or dialog around the field stays open; once the field is empty, Escape closes it as usual. For a field that suggests values as the user types, use [Combobox](../combobox/+page.md), which follows the [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

| Key    | Action                                                                          |
| ------ | ------------------------------------------------------------------------------- |
| Tab    | Moves focus to the field.                                                       |
| Escape | Clears the field. In an empty field, does nothing.                              |
| Enter  | Calls `onsearch`, and submits the form the field is in, as a native input does. |

## Forms

SearchField takes part in native forms. The field submits its text under `name`, an empty string while it's empty, as a native input does: text typed before the page loads its JavaScript submits too.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the field belongs to, when it sits outside it.
- **`required`** stops the form submitting while the field is empty, and the browser shows its message on the field. Constraints you pass, such as `minlength` or `pattern`, work the same way.
- **`disabled`** stops the field changing, and it submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid`, borders it in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the field had when it mounted, and calls `onchange` if that changed it.

## Theming

The field is bordered in `--ui-color-border` on `--ui-color-bg`, rounded by `--ui-radius-md`, and fills the width it's given; sized to its content, as in a flex row, it keeps at least `--ui-field-min-inline-size` where there's room. Its search icon and clear button are drawn in `--ui-color-fg-muted` at `--ui-icon-size`. Focus draws a ring in `--ui-color-accent`, and an error borders it in `--ui-color-danger`. SearchField reads these tokens:

<UsedTokens module="search-field" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="search-field" />
