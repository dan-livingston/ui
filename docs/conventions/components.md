# Components

## Logic

Put logic that doesn't touch the DOM (filtering, index math, parsing, formatting) in the component's sibling `.ts` module, and unit-test it in Node. Public types live there too, so `.ts` files import them with full type information.

## API

- Type props with a `Props` interface. Add a `/** */` comment to a prop only when its name and type don't tell the whole story ("values must be unique").
- Make the primary value `$bindable`, and pair it with an `on<event>` callback that fires only when the value actually changes.
- Customize rendering with snippet props (`option`, `empty`).
- Take every piece of user-facing text from props or snippets, so the consumer controls language. A part with no text supplied isn't rendered.
- Generate element IDs with `$props.id()`.

## Accessibility

- Implement the matching [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/), and link it in a comment at the top of the component.
- Reserve `svelte-ignore` for a11y false positives, with a comment above it explaining why the warning doesn't apply.
