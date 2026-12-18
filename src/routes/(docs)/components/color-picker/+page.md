---
section: Components
---

<script>
	import { name } from '../../../../../package.json';
	import Api from '../../../../site/Api.svelte';
	import Example from '../../../../site/Example.svelte';
	import UsedTokens from '../../../../site/UsedTokens.svelte';
	import * as basic from './examples/Basic.svelte?example';
	import * as value from './examples/Value.svelte?example';
	import * as size from './examples/Size.svelte?example';
	import * as disabled from './examples/Disabled.svelte?example';
	import * as rightToLeft from './examples/RightToLeft.svelte?example';
	import * as themed from './examples/Themed.svelte?example';
	import * as form from './examples/Form.svelte?example';
</script>

# ColorPicker

An area for saturation and brightness, a hue slider and a hex field that together pick a color, by pointer or keyboard.

<Example example={basic} label="Basic example" />

## Import

```js
import { ColorPicker } from '{name}'; // [!eval ="{name}"]
```

## Usage

`label` names the picker as a whole. `areaLabel`, `hueLabel` and `hexLabel` name its three controls: the area, the hue slider, and the text field, whose label is shown beside a swatch of the color.

`areaValueText` and `hueValueText` put each slider's value in words for screen readers to announce, in your users' language. The area moves on two axes, so `areaValueText` gets its saturation and brightness as whole percentages and returns text that names both, such as "40% saturation, 80% brightness". `hueValueText` gets the hue in degrees and returns text such as "200 degrees".

### Value

`value` is the color as `#rrggbb`, the form a native color input's value takes. Bind it to follow it. The picker also reads three digits and capitals, such as `#F0A`, and falls back to black, `#000000`, for a value that isn't a hex color, as a native color input does. A color the picker sets is always six lowercase digits.

The area moves saturation across and brightness up, and the slider moves the hue. A gray has no hue and black no saturation, so the picker keeps the hue and saturation last picked while the color passes through them, and returns to them after.

The hex field takes three or six hex digits, with or without the `#`, when it loses focus or on Enter. Text that isn't a hex color reverts to the value without a message. If your users might type a color name, say in `description` which form the field takes.

<Example example={value} label="Value example" />

### Size

The picker fills the width it's given, keeping at least `--ui-field-min-inline-size` where it's sized to its content and there's room; set its width with `style` or `class`. `--color-picker-area-block-size` sets the area's height, `10rem` unless you set it.

<Example example={size} label="Size example" />

### Disabled

A disabled color picker can't be changed, leaves its controls out of the tab order, and submits nothing.

<Example example={disabled} label="Disabled example" />

### Right to left

In right-to-left text, saturation rises toward the left, the hue runs from the right, and the swatch sits at the right of the hex field. The left arrow moves the area and the hue slider toward their end.

<Example example={rightToLeft} label="Right to left example" />

### Theming a subtree

<Example example={themed} label="Theming example" />

## Accessibility

The WAI-ARIA Authoring Practices have no pattern for a color picker. ColorPicker's area and hue slider each follow the [slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/): each has a thumb with the `slider` role that takes focus. The area's thumb moves on two axes: its `aria-valuenow` is the saturation, and its `aria-valuetext` gives both saturation and brightness. The hue slider's value runs from 0 to 360 degrees. The hex field is a plain text input with a visible label. The three form a `group` named by the label. Pressing anywhere in the area or along the hue track moves the thumb there, and dragging moves it on.

In the area:

| Key         | Action                               |
| ----------- | ------------------------------------ |
| Right Arrow | Increases saturation by one percent. |
| Left Arrow  | Decreases saturation by one percent. |
| Up Arrow    | Increases brightness by one percent. |
| Down Arrow  | Decreases brightness by one percent. |
| Page Up     | Increases brightness by ten percent. |
| Page Down   | Decreases brightness by ten percent. |
| Home        | Sets saturation to none, a gray.     |
| End         | Sets saturation to full.             |

On the hue slider:

| Key                    | Action                           |
| ---------------------- | -------------------------------- |
| Right Arrow, Up Arrow  | Increases the hue by a degree.   |
| Left Arrow, Down Arrow | Decreases the hue by a degree.   |
| Page Up                | Increases the hue by 36 degrees. |
| Page Down              | Decreases the hue by 36 degrees. |
| Home                   | Sets the hue to 0 degrees.       |
| End                    | Sets the hue to 360 degrees.     |

In the hex field:

| Key   | Action                                                                  |
| ----- | ----------------------------------------------------------------------- |
| Enter | Takes the typed color, without submitting the form if the text changed. |

In right-to-left text, Left Arrow increases saturation and the hue, and Right Arrow decreases them.

The area, hue track and swatch keep their colors in forced colors mode, since the colors are what they show.

## Forms

ColorPicker takes part in native forms. A hidden input submits its value.

<Example example={form} label="Form example" />

- **`name`** submits the value, as `#rrggbb`, under that name.
- **`form`** names the form the color picker belongs to, when it sits outside it.
- **`disabled`** stops the color picker changing, and it submits nothing.
- **`description`** is shown under the label and linked to the area, the hue slider and the hex field through `aria-describedby`.
- **`error`** marks all three `aria-invalid`, borders the hex field in the danger color, and shows the message. It doesn't block submission: check the value yourself, as the example does.
- **Resetting the form** restores the value the color picker had when it mounted, and calls `onchange` if that changed it.

A color picker always holds a value, so there's no `required`, as a native color input ignores it. Enter in the hex field submits the form only once the field shows the value, so a color typed but not yet taken is never left out.

## Theming

The thumbs are `--ui-space-4` across and show a focus ring of `--ui-color-accent`. The area and hex field use `--ui-radius-md`, and the hue track and swatch `--ui-radius-sm`. ColorPicker reads these tokens:

<UsedTokens module="color-picker" />

Override any of them on `:root`, or on an element to theme only what's inside it, as [Theming](../../theming/+page.md) shows and [Theming a subtree](#theming-a-subtree) does.

## API

<Api module="color-picker" />
