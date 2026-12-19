# Components

## Logic

Put logic that doesn't touch the DOM (filtering, index math, parsing, formatting) in the component's sibling `.ts` module, with its public types, and unit-test it in Node. Logic shared by several components goes in its own folder in `src/lib` (`src/lib/list-navigation`), tested the same way. Logic holding rune state lives in a `.svelte.ts` module (`src/lib/date-field/date-entry.svelte.ts`) and is tested in a `.svelte.test.ts` file, which runs in the browser, where runes work.

## API

- Type props with a `<Name>Props` interface in the component's `.ts` module (see [Attributes and refs](#attributes-and-refs)). Add a `/** */` comment to a prop only when its name and type don't tell the whole story ("values must be unique").
- Expose state by what it is:

  | State                                                                                                                                                                                                  | API                                                                |
  | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
  | The primary value, which the user or component changes                                                                                                                                                 | `$bindable`, plus `on<event>`, fired only when it actually changes |
  | A value only displayed (Meter's)                                                                                                                                                                       | Plain prop                                                         |
  | Other lasting state: secondary (Checkbox's `indeterminate`), view (Calendar's month), a filter (Command's `query`)                                                                                     | `$bindable`, no callback                                           |
  | State reset each time a popup opens (the month DatePicker's calendar opens on), or a play state the APG pattern gives to an inner control the user starts and stops (whether Carousel's rotation runs) | Internal                                                           |
  | Whether a popup is open, where focus leaving it or picking in it closes it (MenuButton's menu); a standalone disclosure's open state (Popover's) is lasting state                                      | Internal                                                           |

- Customize rendering with snippet props (`option`, `empty`).
- Take every piece of user-facing text from props or snippets, so the consumer controls language. A part with no text supplied isn't rendered.
- Generate element IDs with `$props.id()`.

### Attributes and refs

A component accepts any attribute beyond its props, and lands it where the consumer means it.

- Put `class` and `style`, which size and place the whole component, on the root, merging `class` with the component's own (`class={['combobox', className]}`).
- Spread every other attribute (`...rest`) on the **primary element**: the one that receives focus or carries the semantics. An element around it that carries the widget's role or a named landmark wins (Tabs' tablist, Toast's region around its list), so a consumer's `aria-labelledby` names the widget. A wrapper that takes a role only some of the time, copying the primary element's name, doesn't win: Table's scroller is a region only while the table overflows it, so `...rest` stays on the table. Where several items take focus and nothing around them has a role, as in Accordion, it's the root; so it is where nothing has a role and the one control is optional, or the consumer may render the content (CodeBlock), since the root is the only element always there.
- Offer a `ref` prop, `$bindable()` without a fallback, bound to the primary element with `bind:this`. A fallback would make `bind:ref={undefined}` throw.
- Spread `...rest` before the component's own attributes, so the ones it owns (`role`, `type`, ARIA state, `value`) win, and omit those from the type.
- Merge where the consumer has a real reason to add: append a consumer `aria-describedby` after the component's IDs, and use a consumer `id` in place of the generated one, with every reference (`for`, `aria-*`) following it.
- Where the consumer renders the primary element through a snippet (the tooltip's trigger), pass the snippet a function that merges the consumer's attributes into the component's (`{...trigger({ style })}`).
- Compose event handlers the component uses on the primary element: call the consumer's first, and skip the component's own when `event.defaultPrevented` is set (so for non-cancelable events such as `input` and `blur`, both always run). Handlers the component doesn't use pass through in `...rest`.
- Export the `<Name>Props` type from `src/lib/index.ts`. It extends the primary element's attributes from `svelte/elements`, minus the owned ones and the props it declares itself.

## Form controls

A component that holds data the user enters takes part in native forms. Components aren't custom elements, so `ElementInternals` isn't available; a hidden input submits the value instead.

What submits nothing natively submits nothing here: a toggle button's pressed state, view state that picks what's shown (the selected tab, TreeView's node), and commands (Menubar's checkbox items, Command). A choice that must reach a form belongs in a checkbox, switch or radio group. Such a component with a text input (Command) owns `name`, `form` and `disabled`, so its query can't half-submit, and Enter runs its active item rather than submitting.

- Accept `name`, `form`, `required`, `disabled`, `description` and `error`. `description` and `error` are strings; an absent one renders nothing. A control holding two separately named values takes a name for each (DateRangePicker's `startName`, `endName`) in place of `name`. A control that always holds a value (Slider) takes no `required`.
- The visible input is the [primary element](#attributes-and-refs), with `...rest` and `ref`; the hidden input gets nothing from `...rest`. A control with several focusable parts (ColorPicker, RadioGroup) has the group around them as its primary element, so `aria-labelledby` names the whole control, but a consumer's `aria-describedby` goes on each input, after the description and error, since a screen reader doesn't read a group's description when focus enters a field. The inputs' handlers aren't composed with the consumer's, which sit on the group and see bubbled events after them.
- Submit as the native equivalent would:

  | Control                                                                                     | Submits through                                                                                              |
  | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
  | One value                                                                                   | `<input type="hidden" {name} {form} value={value ?? ''} {disabled}>`: `""` when empty, nothing when disabled |
  | A value per name (DateRangePicker)                                                          | One such hidden input per name                                                                               |
  | On or off (Switch)                                                                          | As a checkbox: `value` (`"on"` unless set) while on, nothing while off (`disabled={disabled \|\| !checked}`) |
  | Several values (multiple Listbox)                                                           | One hidden input per value, in option order; none while empty                                                |
  | Radio group                                                                                 | The checked value, nothing while none is checked (`disabled={disabled \|\| checked === undefined}`)          |
  | A native text input or textarea holding the text it submits (TextField, TextArea, OtpField) | The input itself takes `name`; no hidden input                                                               |

  A text input submits itself so text typed before hydration submits, autofill and password managers see the name, and a password never sits in a hidden input's `value` attribute. Any other visible input has no `name` but gets `form`, which the reset listener reads; where the primary element can't take `form` (Listbox's list), `<input type="hidden" {form} disabled>` carries it.

- Put native constraints such as `required` on the visible input, so `checkValidity()`, `:invalid` and the browser's message work there. Where the primary element can't carry one (Select's button), or its value isn't the control's (a multiple Combobox's input, which holds only the query), put it on [`HiddenConstraint`](../../src/lib/forms/HiddenConstraint.svelte) (`src/lib/forms`): a visually hidden, unnamed, `aria-hidden` input that passes focus to the primary element. On `invalid`, which `checkValidity()` fires too, it cancels the browser's message, shows `validationMessage` as the error (a consumer's `error` wins) and focuses the primary element if first invalid (`takeInvalid` in `hidden-constraint.ts`). Mark the primary element `aria-required` and, when invalid, `aria-invalid`, or, where its role forbids them (Calendar's grid), the elements inside it that take focus.
- Only native constraints block submission. The only one a component sets on its own input is `required`; a consumer's `minlength`, `maxlength` or `pattern` on a native text input or textarea works as usual unless the component owns it (OtpField's `maxlength`). `error` is presentation only: it sets `aria-invalid="true"` and shows the message, never `setCustomValidity`. So is a range or step a text input can't carry (NumberField's `min`, `max`): an out-of-range value is marked `aria-invalid` but submits, and the control moves a typed value into range on leave or Enter, so only a value the consumer sets can submit outside it. Style invalid on `[aria-invalid='true']`, not `:invalid` or `:user-invalid`.
- Render label, description, control and error in that order, counting a list of the control's selections (a multiple Combobox's) as part of the control, with no required marker (the consumer puts one in `label`), and none of them a live region. Text a control shows in answer to the user's own step through a choice that takes several, such as RangeCalendar's `endPrompt` asking for the second date, may be a polite live region after the error, empty until it's needed. Link description and error with `fieldIds` and `fieldDescribedBy` (`src/lib/forms/described-by.ts`).
- On reset, restore the value the control had at mount and call `on<event>` if it changed. Listen for `reset` on the input's root node in the capture phase, acting when the target is the input's form at that moment (so a changed or later-rendered `form` works), and restore in a `setTimeout`, after the browser resets fields, skipping a cancelled reset.
- Enter follows the native control. In a single-line text control it submits, unless a popup is open, the text doesn't match the value, or leaving would change the value (NumberField's settling into range and onto a step): then it applies the change, and the next Enter submits. A textarea and radios never submit on Enter; a select-only control follows its APG pattern (Select's list opens; Listbox does nothing) and never submits, as a native select doesn't.

## Direction

- Inherit direction from the page; never set `dir`. Only text that reads left to right in every script, as numbers and OtpField's code do, lays out with `direction: ltr`. A control laid over such text keeps to its side of it, in the same direction: CodeBlock's copy button stays at the end of the code's lines, where on the page's end side it would cover their start.
- Map horizontal arrow keys through the primary element's computed `direction`, or, for a popup beside it (MenuButton's menu), that of the element around both.
- Mirror only icons that point along the line (a submenu arrow) under `:dir(rtl)`; not symmetric ones, media ones that point along time (play), or ones that point nowhere (a magnifier).

The layout side is in [styling.md](styling.md#direction).

## Server rendering

Consumers render components with SvelteKit on the server, so every component renders there and hydrates in the browser without a warning.

- Touch the DOM, `window` and `document` only in attachments, effects and event handlers, which don't run on the server; never in the script's top level or the markup.
- Generate IDs only with `$props.id()`, never with a counter or `Math.random()`, so the server's HTML and the client agree.
- Make the first render depend only on props, never on browser state such as `matchMedia`, the computed `direction` or the viewport. Read that state when the user acts.
- The clock is browser state: mark today only once mounted (Calendar's `aria-current="date"`). Where something must show before then and no prop says what (Calendar's month), fall back on the clock, with the prop's comment telling server-rendering apps to pass it.
- Render what a form needs before JavaScript loads: the visible input shows the selected label and the hidden input carries the value, or, in a text input that submits itself, the input carries both.

## Accessibility

- Implement the matching [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/), linked in a comment at the top of the component, or, with no pattern even close (Separator), link the WAI-ARIA role. An element with no role either (Kbd's `<kbd>`) links its HTML spec and the closest ARIA feature (`aria-keyshortcuts`).
- Reserve `svelte-ignore` for a11y false positives, with a comment above it explaining why the warning doesn't apply, such as a warning against what the APG pattern requires (`a11y_no_noninteractive_tabindex` on Feed's articles). One deliberate exception: an area with no role of its own that must take focus so the keyboard can open a popup over it (ContextMenu's) may ignore `a11y_no_noninteractive_tabindex`; its page tells consumers to give it a role and name, and a `tabindex` prop removes it from the tab order where its content takes focus.
