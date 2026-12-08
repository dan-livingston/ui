# Finding format

Every reviewer reports findings in this shape:

```
[must-fix] src/lib/combobox/Combobox.svelte:42 — Escape leaves the typed query in place
Evidence: the rule, requirement, test or mutant this rests on, quoted or cited.
Fix: the concrete change.
```

- **must-fix**: wrong behavior, a missing requirement, or a convention broken in a way that reaches consumers or the published package.
- **should-fix**: worth fixing before merge, but nothing breaks without it.
- **question**: a choice only the user can make, such as a convention that looks wrong for the case in front of you or a requirement with more than one valid reading. In place of `Fix:`, give `Options:` with the choices and what each means, then `Recommended: <option> — <one-line why>`.

Polish beyond these stays unreported. Cite a line in the user's files, never in the diff file. Report only what your instructions ask for; with nothing to report, write `No findings.`
