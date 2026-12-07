# Components

## Logic

Put logic that doesn't touch the DOM (filtering, index math, parsing, formatting) in the component's sibling `.ts` module, and unit-test it in Node. Public types live there too, so `.ts` files import them with full type information.

## API

- Type props with a `Props` interface. Add a `/** */` comment to a prop only when its name and type don't tell the whole story ("values must be unique").
- Make the primary value `$bindable`, and pair it with an `on<event>` callback that fires only when the value actually changes.
- Customize rendering with snippet props (`option`, `empty`).
- Take every piece of user-facing text from props or snippets, so the consumer controls language. A part with no text supplied isn't rendered.
- Generate element IDs with `$props.id()`.

## Form controls

A component that holds a value the user edits takes part in native forms. Components aren't custom elements, so `ElementInternals` isn't available; a hidden input submits the value instead.

- Accept `name`, `required`, `disabled`, `description` and `error`. `description` and `error` are strings, and an absent one renders nothing.
- Submit through `<input type="hidden" {name} value={value ?? ''} {disabled}>`, so an empty value submits `""` and a disabled control submits nothing. The visible input has no `name`.
- Put native constraints such as `required` on the visible input, so `checkValidity()`, `:invalid` and the browser's message work there.
- `error` is presentation only: it sets `aria-invalid="true"` and shows the message. It never calls `setCustomValidity` or blocks submission; only native constraints do. Style the invalid state on `[aria-invalid='true']`, not `:invalid` or `:user-invalid`.
- Render label, description, control and error in that order, with IDs `${id}-description` and `${id}-error`. Link the description and error through `aria-describedby`, in that order, listing only the parts that render. Don't make them live regions.
- Render no required marker; the consumer puts one in `label`.
- Listen for `reset` on the input's form. The event fires before the browser resets the fields, so restore the value the control had at mount afterwards (in a `setTimeout`, skipping a cancelled reset), and call `on<event>` if the value changed.
- While a popup is open, or the visible text doesn't match the value, Enter never submits the form. Otherwise Enter submits the form as usual.

## Accessibility

- Implement the matching [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/), and link it in a comment at the top of the component.
- Reserve `svelte-ignore` for a11y false positives, with a comment above it explaining why the warning doesn't apply.
