# Components

## Logic

Put logic that doesn't touch the DOM (filtering, index math, parsing, formatting) in the component's sibling `.ts` module, and unit-test it in Node. Public types live there too, so `.ts` files import them with full type information.

Logic that more than one component uses goes in its own plain folder in `src/lib` instead (`src/lib/list-navigation`, `src/lib/events`), unit-tested in Node the same way. Logic that holds rune state, in a `.svelte.ts` module such as `src/lib/date-field/date-entry.svelte.ts`, is unit-tested in a `.svelte.test.ts` file instead, which runs in the browser, where runes work.

## API

- Type props with a `<Name>Props` interface in the component's `.ts` module (see [Attributes and refs](#attributes-and-refs)). Add a `/** */` comment to a prop only when its name and type don't tell the whole story ("values must be unique").
- Make a primary value that the user or the component changes `$bindable`, and pair it with an `on<event>` callback that fires only when the value actually changes. A value the component only displays, such as Meter's, is a plain prop: nothing inside it would ever write the binding. A secondary state the component changes alongside the primary value, such as Checkbox's `indeterminate`, which toggling clears and a reset restores, is `$bindable` with no callback of its own: a consumer who needs to follow it binds it. So is view state the user changes on its own, such as the month Calendar shows: it isn't data the user enters, and a native date input has no event for it either. A control's own play state, such as whether Carousel's rotation runs, stays internal: its APG pattern gives that state to the rotation control, which the user starts and stops. So does view state that lives only while a popup is open and resets each time it opens, such as the month DatePicker's calendar shows: a binding would have nothing lasting to report.
- Customize rendering with snippet props (`option`, `empty`).
- Take every piece of user-facing text from props or snippets, so the consumer controls language. A part with no text supplied isn't rendered.
- Generate element IDs with `$props.id()`.

### Attributes and refs

A component accepts any attribute beyond its props, and lands it where the consumer means it.

- Put `class` and `style` on the root element, merging `class` with the component's own (`class={['combobox', className]}`). They size and place the component as a whole.
- Spread every other attribute (`...rest`) on the **primary element**: the one that receives focus or carries the semantics, or the root when that's the only element. A component made of repeated items with no single focus target, as in Accordion, where each header takes focus, has the root as its primary element, unless an element carries the widget's role around them: Tabs' tablist and Menubar's menubar are primary, so a consumer's `aria-labelledby` names the widget. Likewise a named landmark around the element that takes focus, such as Toast's region around its list, is primary: the landmark is what a consumer names.
- Offer a `ref` prop, `$bindable()` without a fallback, bound to the primary element with `bind:this`. A fallback would make `bind:ref={undefined}` throw.
- Spread `...rest` before the component's own attributes, so the ones it owns (`role`, `type`, ARIA state, `value`) win. Omit those from the type too.
- Merge where the consumer has a real reason to add: append a consumer `aria-describedby` after the component's IDs, and use a consumer `id` in place of the generated one, with every reference (`for`, `aria-*`) following it.
- Where the consumer renders the primary element through a snippet, as the tooltip's trigger is, pass the snippet a function that takes the consumer's own attributes and returns them merged with the component's (`{...trigger({ style })}`), so a consumer value never silently replaces one the component needs.
- Compose event handlers the component uses on the primary element: call the consumer's first, and skip the component's own when `event.defaultPrevented` is set. Only cancelable events can be prevented, so for `input`, `blur` and the like both always run. Handlers the component doesn't use pass through in `...rest`.
- Define the props type as `<Name>Props` in the component's `.ts` module and export it from `src/lib/index.ts`, extending the primary element's attributes from `svelte/elements` minus the owned ones and the props it declares itself.

## Form controls

A component that holds a value the user edits takes part in native forms. Components aren't custom elements, so `ElementInternals` isn't available; a hidden input submits the value instead.

A button isn't a form control, even a toggle one: like a native toggle button, its pressed state submits nothing. A pressed state that must reach a form belongs in a checkbox or switch.

Nor is a value that picks what's shown rather than holding data the user enters, such as the selected tab in tabs or the selected node in TreeView, whose selection follows focus as a file browser's does: it's view state, and native forms have nothing like it to submit.

Nor are a menu's checkbox and radio items, as in Menubar: like a toggle button's pressed state, they're commands and settings, and a native menu submits nothing. A choice that must reach a form belongs in a checkbox or radio group.

- Accept `name`, `form`, `required`, `disabled`, `description` and `error`. `description` and `error` are strings, and an absent one renders nothing. A control that holds two values a form names apart, such as DateRangePicker's first and last dates, takes a name for each (`startName`, `endName`) in place of `name`, as two native date inputs would have. A control that always holds a value, such as Slider, takes no `required`: nothing could fail it, a native range input ignores it, and ARIA doesn't allow `aria-required` on a slider.
- The visible input is the [primary element](#attributes-and-refs): it gets `...rest` and `ref`. The hidden input gets nothing from `...rest`. A control made of several focusable parts, whether one per value, as in DateRangePicker, several for one value, as ColorPicker's area, hue slider and hex field, or one per option, as RadioGroup's radios, has the group around them as its primary element, as Tabs' tablist is, so a consumer's `aria-labelledby` names the whole control. A consumer's `aria-describedby` goes to each input instead, after the description and error, since a screen reader doesn't read a group's description when focus enters a field. The inputs' own handlers aren't composed with the consumer's: those on the group see the events that bubble, after the inputs' own.
- Submit through `<input type="hidden" {name} {form} value={value ?? ''} {disabled}>`, so an empty value submits `""` and a disabled control submits nothing. A control with a name per value, such as DateRangePicker, has a hidden input for each. A control that is only on or off, such as Switch, submits as a native checkbox does instead: its `value` (`"on"` unless set) while on, and nothing while off, with `disabled={disabled || !checked}`. A control that holds several values, such as a multiple Listbox, submits as a native multiple select does: one hidden input per value, in option order, and nothing while it holds none. A RadioGroup submits as a native radio group does: its checked value, and nothing while no radio is checked, with `disabled={disabled || checked === undefined}`. A native text input that holds exactly the text it submits, as TextField's does, is the exception: it takes `name` itself and has no hidden input, so text typed before the page hydrates still submits, autofill and password managers see the name, and a password never sits in plain text in a hidden input's `value` attribute, which a hidden input reflects its value to. Otherwise the visible input has no `name`, but also gets `form`, so its `form` property, which the reset listener checks, names the same form. Where the primary element can't take `form`, as Listbox's list can't, a disabled hidden input with no `name` (`<input type="hidden" {form} disabled>`) carries `form` for the reset listener instead.
- Put native constraints such as `required` on the visible input, so `checkValidity()`, `:invalid` and the browser's message work there.
- Where the primary element can't carry a constraint, such as Select's button or Listbox's list, put the constraint on a visually hidden input instead: `tabindex="-1"`, `aria-hidden="true"`, no `name`, and passing any focus it gets on to the primary element. Mark that element `aria-required`, or, where its role forbids it, as Calendar's grid does, the elements inside it that take focus: Calendar marks its dates `aria-required` and `aria-invalid`. On the input's `invalid` event, cancel the browser's message, which would point at the hidden input, show the input's `validationMessage` as the error (a consumer's `error` wins), and focus the primary element if the input is the form's first invalid field. [`HiddenConstraint`](../../src/lib/forms/HiddenConstraint.svelte) in `src/lib/forms` is that input: it does all of this, through `takeInvalid` in `hidden-constraint.ts`, and keeps its value in step with the control's after a form reset. `checkValidity()` fires `invalid` too, so a script that checks validity also shows the message and moves focus, as in React Aria.
- `error` is presentation only: it sets `aria-invalid="true"` and shows the message. It never calls `setCustomValidity` or blocks submission; only native constraints do. Style the invalid state on `[aria-invalid='true']`, not `:invalid` or `:user-invalid`.
- Render label, description, control and error in that order. Take the description's and error's IDs from `fieldIds`, and link them through `aria-describedby` with `fieldDescribedBy` (both in `src/lib/forms/described-by.ts`), which lists the description then the error, only the parts that render. Don't make them live regions.
- Render no required marker; the consumer puts one in `label`.
- Listen for `reset` on the input's root node (the document, or its shadow root) in the capture phase, acting only when the event's target is the input's form at that moment, so a `form` attribute that changes or names a form rendered later still works. The event fires before the browser resets the fields, so restore the value the control had at mount afterwards (in a `setTimeout`, skipping a cancelled reset), and call `on<event>` if the value changed.
- In a control the user types into, such as Combobox, Enter never submits the form while a popup is open or the visible text doesn't match the value. Otherwise Enter submits the form as usual. So it does from a RadioGroup's radios, as from native radios.
- A select-only control follows its APG pattern instead: Enter opens Select's list, and does nothing in Listbox. Enter on a native select never submits either.

## Direction

- Inherit direction from the page; never set `dir`.
- Map horizontal arrow keys through the primary element's computed `direction`, so the key pointing toward the end moves toward the end. Where the keys move through a popup that sits beside the primary element rather than inside it, as MenuButton's menu sits beside its button, read the direction of the element around both instead: the popup takes its layout from there, so a `dir` on the primary element alone can't swap the arrows without mirroring the popup.
- Mirror an icon that points along the inline axis, such as a submenu arrow, under `:dir(rtl)`. A symmetric one, such as the combobox's down chevron, stays as it is, and so does a media icon such as play, which points along time rather than the line, as the carousel's rotation control does.

The layout side is in [styling.md](styling.md#direction).

## Server rendering

Consumers render components with SvelteKit on the server, so every component renders there and hydrates in the browser without a warning.

- Touch the DOM, `window` and `document` only in attachments, effects and event handlers, never in the script's top level or the markup. Attachments and effects don't run on the server.
- Generate IDs only with `$props.id()`, never with a counter or `Math.random()`, so the server's HTML and the client agree. Svelte rewrites an ID that differs while hydrating, but until then the page carries the server's.
- Make the first render depend only on props, never on browser state such as `matchMedia`, the computed `direction` or the viewport. Read that state when the user acts, as the arrow keys read `direction`.
- The clock counts as browser state: the server's date and time zone needn't match the user's. Mark today only once mounted, as Calendar's `aria-current="date"` is. Where a component must show something before then and no prop says what, as Calendar's month without `month` or `value`, it may fall back on the clock, with its prop's comment telling server-rendering apps to pass the prop.
- Render what a form needs before JavaScript loads: the visible input shows the selected label and the hidden input carries the value, or, in a text input that submits itself, the input carries both.

## Accessibility

- Implement the matching [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/), and link it in a comment at the top of the component. Where the APG has no pattern even close, as for Separator's static line, link the WAI-ARIA role the component implements instead.
- Reserve `svelte-ignore` for a11y false positives, with a comment above it explaining why the warning doesn't apply. A warning against something the component's APG pattern itself requires is one, such as `a11y_no_noninteractive_tabindex` on Feed's articles, which the feed pattern makes focusable. One deliberate exception: an area that must take focus so the keyboard can open a popup over it, with no role of its own to give it, such as ContextMenu's, may ignore `a11y_no_noninteractive_tabindex`. Its role and name are the consumer's to give, so its page says so, and a `tabindex` prop takes it out of the tab order where its content can take focus itself.
