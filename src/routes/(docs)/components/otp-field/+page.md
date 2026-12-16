---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as characters from './examples/Characters.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as length from './examples/Length.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as value from './examples/Value.svelte?example';
</script>

# OtpField

A labelled field for a one-time code, such as one sent by text message, with a box for each character.

<Example example={basic} label="Basic example" />

## Import

```js
import { OtpField } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

Bind `value` to follow the code, or set it to start the field filled in; it's empty unless you do. `onchange` receives the new code each time the user changes it, keystroke by keystroke. `oncomplete` receives the code when an edit fills the last box, so you can check it, or submit the form, without a button press. A field that submits itself changes what's on screen as the user types, so say so beforehand, as the [form example](#forms) does in its `description`: WCAG's [On Input](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html) asks for that warning.

The field takes only the characters a code can hold. Anything else the user types is refused, and a pasted code is cleaned up, so `123-456` or `Your code is 123456` fills in `123456`. Digits in another script, such as `٤`, become ASCII ones. Typing past the last box is refused, as a native `maxlength` refuses it.

<Example example={value} label="Value example" />

### Length

`length` sets how many characters the code has, and so how many boxes there are: 6 unless you set it. Screen readers don't see the boxes, so say how long the code is in `label` or `description`.

<Example example={length} label="Length example" />

### Characters

`characters` is `numeric` unless you set it, which takes digits only and asks a phone for its number pad. `alphanumeric` takes ASCII letters too, keeping their case, and asks for the full keyboard.

<Example example={characters} label="Characters example" />

### Disabled

A disabled field can't be edited, is left out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Right to left

In right-to-left text the label, description and boxes start at the right. The code still reads left to right, as numbers do in right-to-left scripts, so its first character is in the leftmost box.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a code field. OtpField is one native text input, which has the [`textbox` role](https://www.w3.org/TR/wai-aria-1.2/#textbox), drawn as a row of boxes. It isn't an input per box, a composite widget such as the APG's [toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/) that the arrow keys move through: like [GOV.UK's pattern for a security code](https://design-system.service.gov.uk/patterns/confirm-a-phone-number/), it keeps the code in one input, which accepts the code with spaces and hyphens in it. With one input:

- A screen reader announces one field, by its label, and reads the code as a whole. The boxes are hidden from it.
- `autocomplete="one-time-code"` lets a phone offer a code it just received, and password managers fill it in.
- Pasting, selecting, deleting and moving the caret work as in any field. While the field has focus, a ring marks the box the next character goes in, or the boxes a selection covers, and an empty box shows a caret. Once the code is full the ring marks the caret's box, but typing is refused there, as in a field with a `maxlength`: select a character, or delete one, to change it.
- Pressing a box selects its character, so typing replaces it, and pressing an empty box puts the caret after the code. The ring moves there as soon as the mouse button goes down, and dragging across boxes selects their characters as it goes.

Its label names it, and its description and error describe it.

| Key                      | Action                                                         |
| ------------------------ | -------------------------------------------------------------- |
| Tab                      | Moves focus to the field, and out of it.                       |
| Left Arrow / Right Arrow | Moves the caret, and the ring, one box.                        |
| Home / End               | Moves the caret to the first box, or after the last character. |
| Shift + an arrow key     | Selects characters, ringing their boxes.                       |
| Backspace / Delete       | Deletes the character before, or after, the caret.             |
| Enter                    | Submits the form, as in a native text input.                   |

## Forms

OtpField takes part in native forms. The input submits the code under `name`, an empty string while it's empty, as a native text input does, so a code typed before the page loads its JavaScript submits too.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name.
- **`form`** names the form the field belongs to, when it sits outside it.
- **`required`** stops the form submitting while the field is empty, and the browser shows its message on the field. A code with fewer characters than `length` still submits: check it yourself, as you check that it's right.
- **`disabled`** stops the field changing, and it submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid`, borders its boxes in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the field had when it mounted, and calls `onchange` if that changed it.

## Theming

Each box is bordered in `--ui-color-border` on `--ui-color-bg` and rounded by `--ui-radius-md`. The box where typing goes is ringed in `--ui-color-accent`, and an error borders every box in `--ui-color-danger`. OtpField reads these tokens:

<UsedTokens module="otp-field" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="otp-field" />
