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
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as types from './examples/Types.svelte?example';
	import * as value from './examples/Value.svelte?example';
</script>

# TextField

A labelled field the user types a single line of text into.

<Example example={basic} label="Basic example" />

## Import

```js
import { TextField } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

Bind `value` to follow the text, or set it to start the field filled in; it's empty unless you do. `onchange` receives the new text each time the user changes it, keystroke by keystroke.

<Example example={value} label="Value example" />

### Types

`type` picks the kind of text: `text`, the default, `email`, `password`, `search`, `tel` or `url`. For a search with a clear button and Escape to clear it, use [SearchField](../search-field/+page.md). For a password with a button that shows it, use [PasswordField](../password-field/+page.md). For several lines, use [TextArea](../text-area/+page.md). For a one-time code, such as one sent by text message, use [OtpField](../otp-field/+page.md). Each is the native input of that type, so phones show the matching keyboard, a password is masked, and an `email` or `url` field checks its format when the form submits. Other input attributes, such as `placeholder`, `autocomplete`, `maxlength` or `pattern`, go to the input as they are. Give `autocomplete` where the field asks for something the browser may know, such as `email` or `name`, so it can fill it in.

<Example example={types} label="Types example" />

### Disabled

A disabled field can't be edited, is left out of the tab order, and submits nothing. A value the user should see but not change, and that the form should still submit, wants the native `readonly` attribute instead.

<Example example={disabled} label="Disabled example" />

### Right to left

In right-to-left text the label, description and text start at the right.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a plain text field. TextField is a native text input, which has the [`textbox` role](https://www.w3.org/TR/wai-aria-1.2/#textbox), or `searchbox` with `type="search"`. Its label names it and clicking the label focuses it, and its description and error describe it. A placeholder isn't a label: screen readers may not read it, and it disappears as the user types, so put anything the user needs in `label` or `description`. For a field that suggests values as the user types, use [Combobox](../combobox/+page.md), which follows the [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

| Key   | Action                                                    |
| ----- | --------------------------------------------------------- |
| Tab   | Moves focus to the field.                                 |
| Enter | Submits the form the field is in, as a native input does. |

## Forms

TextField takes part in native forms. The field submits its text under `name`, an empty string while it's empty, as a native input does: text typed before the page loads its JavaScript submits too, and browsers and password managers can recognize the field by its name.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the field belongs to, when it sits outside it.
- **`required`** stops the form submitting while the field is empty, and the browser shows its message on the field. Constraints you pass, such as `minlength` or `pattern`, and the format an `email` or `url` type checks, work the same way.
- **`disabled`** stops the field changing, and it submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid`, borders it in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the field had when it mounted, and calls `onchange` if that changed it.

## Theming

The field is bordered in `--ui-color-border` on `--ui-color-bg`, rounded by `--ui-radius-md`, and fills the width it's given; sized to its content, as in a flex row, it keeps at least `--ui-field-min-inline-size` where there's room. Focus draws a ring in `--ui-color-accent`, and an error borders it in `--ui-color-danger`. TextField reads these tokens:

<UsedTokens module="text-field" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="text-field" />
