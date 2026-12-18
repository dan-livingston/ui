---
name: implement
description: Implement the listed work, review and fix it for up to three rounds of review-work, then commit.
disable-model-invocation: true
argument-hint: '<spec file or description> [--mutate]'
---

# Implement

`$ARGUMENTS`, with `--mutate` removed, is the **spec**: a path to an existing file means that file, any other text is the description verbatim. Ask the user for one if it's empty.

## 1. Implement

Do the work the spec lists, following `docs/conventions`. This step is done when every item in the spec has code and a test that goes **red** if it breaks, and `pnpm run test:fast` passes.

`pnpm run verify` runs every engine and takes a while, so it runs once, in step 3. Until then, check work with the fast runs in [testing.md](../../../docs/conventions/testing.md).

## 2. Review

Read [review-work](../review-work/SKILL.md) and run its steps 1–5 as one **round**, with the spec above as its spec and `--mutate` passed through if given. In step 4, also drop any finding that repeats a should-fix declined in an earlier round. Between steps 4 and 5, check each kept `should-fix`, as below; a declined one leaves the kept findings, so step 5 neither fixes it nor waits on it. Step 5 is done when `pnpm run test:related` passes on the files its fixes touched, in place of `pnpm run verify`. Run rounds until one of these holds:

- three rounds are done
- the latest round kept no `must-fix`, and no `should-fix` survived the check; `question`s alone end the reviewing

Carry each round's fixes, declines, the mutation score and requirement table, and every open `question` forward to the report.

### Should-fix check

Nobody watches these fixes, so weigh each `should-fix` before making it. Fix it unless one of these reasons holds, and name the reason when you decline:

- **out of scope**: it concerns code the spec didn't ask for, beyond what the work touched
- **cost exceeds benefit**: the fix churns more code, or adds more risk, than the problem warrants
- **speculative**: it guards against a scenario with no plausible path in this codebase
- **conflicting**: it contradicts another kept finding or a convention

`must-fix` findings skip the check and are always fixed.

## 3. Verify

Run `pnpm run verify`. On a failure, fix it, then re-run `pnpm run test:related` on the files the fix touched, plus the failing script if it wasn't a test (`check`, `lint:code`, `build`). This step is done when verify has passed, or every failure it raised is fixed and those re-runs pass.

## 4. Commit

If the current branch is `main`, create and switch to a new branch named for the work in kebab-case (`add-combobox-stories`); on any other branch, stay put. Stage everything with `git add -A` and commit with `git commit -m "<subject>"`: the subject is the entire message, one imperative line in the style of `git log --oneline` (`Add Combobox stories`). This repo's commits carry no body and no trailer, so leave out `Co-Authored-By` and any other attribution.

## 5. Report

- The number of rounds run, and why reviewing stopped.
- review-work's step 6 report across all rounds, minus its last line about leaving changes uncommitted.
- **Declined**: one line per declined `should-fix`: `path:line`, the finding, and its reason. The user may overrule any of them.
- Each failure `pnpm run verify` raised in step 3, and its fix.
- The branch and the commit hash.
