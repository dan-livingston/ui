---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as form from './examples/Form.svelte?example';
	import * as completed from './examples/Completed.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
</script>

# Wizard

A form split into steps, filled in one at a time.

<Example example={basic} label="Basic example" />

## Import

```js
import { Wizard } from '{name}'; // [!eval ="{name}"]
```

## Usage

The `panel` snippet renders each step's fields. Every step stays in the page while hidden, so its fields keep what the user typed, without binding them, and submit with the form.

To mark a step the user may skip, say so in its `label`, such as "Newsletter (optional)": the label shows in the step list and in the step's heading. A step with no required fields lets Next past it as it is.

### Forms and validation

Put the wizard inside a `<form>`. Next is the form's submit button, so Enter in a field presses it, but before the last step it moves on instead of submitting. It moves on only once the current step's fields meet their native constraints, such as `required` or `type="email"`; otherwise it focuses the first invalid field and shows the browser's message, as a form's submit would. Back and the steps already passed go back without checking anything.

On the last step the button reads `finishLabel`. It checks every step, from the first, returns to the first one with an invalid field, and only when all are valid submits the form, with the fields of every step. Handle the form's `submit` event, or give it an `action`, as you would any form.

<Example example={form} label="Forms and validation example" />

Without a form around it, the last step's button does nothing once every step is valid.

### Current step

`value` holds the current step's value, and `onchange` reports it whenever the user changes step. Bind `value` to start on a later step or move to one yourself. Every step before the current one is a button that returns to it; `completedLabel`, read after each one's name but not shown, tells assistive technology those steps are done. A step counts as completed by coming before the current one, not by its fields being valid: when you set `value` to a later step, the steps before it read as completed, and Finish still checks them all. The wizard moves in order: going back to a step makes every later step upcoming again, reached only through Next, which checks each one on the way. `stepLabel` gives each step's position, such as "step 2 of 3", read after its heading but not shown, so a screen reader says where the user is as focus moves to a step.

<Example example={completed} label="Current step example" />

### Heading level

Each step's name is a heading, level 2 unless `headingLevel` sets another, to fit the page's outline.

### Right to left

In right-to-left text the steps run from the right, each number to the right of its name, and Back sits at the right with Next at the left.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA APG has no pattern for a wizard, and none comes close. Wizard follows the W3C WAI tutorial on [multi-page forms](https://www.w3.org/WAI/tutorials/forms/multi-page/). Its steps form an ordered list, which marks the current one with `aria-current="step"`. Each step's fields sit in a fieldset, a [`group`](https://www.w3.org/TR/wai-aria-1.2/#group) named by the step's heading. When the user changes step, focus moves to the new step's heading, so a screen reader reads where they are; changing `value` yourself moves no focus. The numbers beside the steps are hidden from assistive technology, which hears each step's position from `stepLabel` instead, read after the heading that takes focus.

The wizard doesn't own the page's `<title>`. Where it fills the page, put the step's position and name there yourself, from `value` or `onchange`, such as "Step 2 of 3: Plan", as the tutorial advises.

| Key          | Action                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Tab          | Moves through the steps already passed, the current step's fields, then Back and Next.                        |
| Enter        | In a field, presses Next: moves on when the step is valid, and on the last step submits the form.             |
| Enter, Space | On a step already passed, returns to it. On Back, returns to the previous step. On Next, as Enter in a field. |

## Theming

The current step's number is filled with `--ui-color-accent`, and the steps passed are checked in it. Wizard reads these tokens:

<UsedTokens module="wizard" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="wizard" />
