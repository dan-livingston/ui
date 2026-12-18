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
	import * as newPassword from './examples/NewPassword.svelte?example';
	import * as noShowButton from './examples/NoShowButton.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as value from './examples/Value.svelte?example';
	import * as visible from './examples/Visible.svelte?example';
</script>

# PasswordField

A labelled field the user types a password into, with a button that shows it so they can check what they typed.

<Example example={basic} label="Basic example" />

## Import

```js
import { PasswordField } from '{name}'; // [!eval ="{name}"]
```

## Usage

### Value

Bind `value` to follow the password as the user types, or set it to start the field filled in; it's empty unless you do. `onchange` receives the new text each time it changes, keystroke by keystroke.

<Example example={value} label="Value example" />

### Showing the password

`showLabel` names the button at the end of the field that shows the password as plain text, and hides it again. The button holds only an icon, an eye that's struck through while the password shows, so the label is its accessible name. It keeps that one name and reports whether it's pressed, so write it as the action of pressing it, such as "Show password".

Bind `visible` to follow whether the password shows, or set it to start it shown. Submitting the form hides it again, so the browser sees a password field and offers to save the password, and so does resetting the form; either way `visible` goes back to `false`.

<Example example={visible} label="Showing the password example" />

### New passwords

`autocomplete` tells password managers what the field holds. It's `current-password` unless you set it, for signing in, so they fill in the saved password. Set `new-password` where the user picks one, as on a sign-up or change-password form, so they suggest a strong one instead. Say what makes a password acceptable in `description`, before the user types, and pass constraints such as `minlength` to the input.

<Example example={newPassword} label="New passwords example" />

### Without a show button

Without `showLabel` there's no button, and the password stays masked. Seeing what they typed helps everyone avoid mistakes, and especially users who type slowly or with a screen magnifier, so leave it out only where that matters less than someone looking over their shoulder.

<Example example={noShowButton} label="Without a show button example" />

### Disabled and read-only

A disabled field and its button can't be used, are left out of the tab order, and submit nothing. A read-only one, with the native `readonly` attribute, can't be edited, but takes focus, still shows its password from the button, and still submits.

<Example example={disabled} label="Disabled and read-only example" />

### Right to left

In right-to-left text the label, description and text start at the right, and the show button sits at the left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a password field. PasswordField is a native password input, which has no ARIA role of its own: screen readers announce it as a password field and don't read its characters aloud. Its label names it and clicking the label focuses it, and its description and error describe it. A placeholder isn't a label: screen readers may not read it, and it disappears as the user types, so put anything the user needs in `label` or `description`.

The show button is a toggle button, following the APG's [button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/): its name stays the same, `aria-pressed` says whether the password shows, and focus stays on it, so a screen reader announces the new state. It's in the tab order after the field, since no key in the field does the same. While the password shows, the field is a text input that the browser doesn't spell-check, capitalize or autocorrect, so the password isn't changed or sent to a spelling service.

The field never blocks pasting, so users can paste from a password manager, which [WCAG's Accessible Authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum) asks of a sign-in form.

| Key   | Action                                                                                                           |
| ----- | ---------------------------------------------------------------------------------------------------------------- |
| Tab   | Moves focus to the field, then to the show button.                                                               |
| Space | On the show button, shows or hides the password.                                                                 |
| Enter | On the show button, shows or hides the password. In the field, submits the form it's in, as a native input does. |

## Forms

PasswordField takes part in native forms. The field submits its text under `name`, an empty string while it's empty, as a native input does, whether the password shows or not: text typed before the page loads its JavaScript submits too, and the password is never written into an attribute of the page.

<Example example={form} label="Form example" />

- **`name`** submits the value under that name, and tells password managers which field holds the password.
- **`form`** names the form the field belongs to, when it sits outside it.
- **`required`** stops the form submitting while the field is empty, and the browser shows its message on the field. Constraints you pass, such as `minlength` or `pattern`, work the same way.
- **`disabled`** stops the field changing, and it submits nothing.
- **`description`** is shown under the label and linked to the field through `aria-describedby`.
- **`error`** marks the field `aria-invalid`, borders it in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Submitting the form** hides a shown password, before your `submit` listener runs.
- **Resetting the form** restores the value the field had when it mounted, calls `onchange` if that changed it, and hides a shown password.

## Theming

The field is bordered in `--ui-color-border` on `--ui-color-bg`, rounded by `--ui-radius-md`, and fills the width it's given; sized to its content, as in a flex row, it keeps at least `--ui-field-min-inline-size` where there's room. Its show button is drawn in `--ui-color-fg-muted` at `--ui-icon-size`. Focus draws a ring in `--ui-color-accent`, and an error borders it in `--ui-color-danger`. PasswordField reads these tokens:

<UsedTokens module="password-field" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="password-field" />
