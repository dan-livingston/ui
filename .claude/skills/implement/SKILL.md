---
name: implement
description: Implement the listed work, review and fix it for up to three rounds of review-work, then commit.
disable-model-invocation: true
argument-hint: '<spec file or description> [--mutate]'
---

# Implement

`$ARGUMENTS`, with `--mutate` removed, is the **spec**: a path to an existing file means that file, any other text is the description verbatim. Ask the user for one if it's empty.

## 1. Implement

Do the work the spec lists, following `docs/conventions`. This step is done when every item in the spec has code and a test that goes **red** if it breaks, and `pnpm run verify` passes.

## 2. Review

Read [review-work](../review-work/SKILL.md) and run its steps 1–5 as one **round**, with the spec above as its spec and `--mutate` passed through if given. Run rounds until one of these holds:

- three rounds are done
- the latest round's step 4 kept no `must-fix` or `should-fix`; `question`s alone end the reviewing

Carry each round's fixes, the mutation score and requirement table, and every open `question` forward to the report.

## 3. Commit

If the current branch is `main`, create and switch to a new branch named for the work in kebab-case (`add-combobox-stories`); on any other branch, stay put. Stage everything with `git add -A` and commit with `git commit -m "<subject>"`: the subject is the entire message, one imperative line in the style of `git log --oneline` (`Add Combobox stories`). This repo's commits carry no body and no trailer, so leave out `Co-Authored-By` and any other attribution.

## 4. Report

- The number of rounds run, and why reviewing stopped.
- review-work's step 6 report across all rounds, minus its last line about leaving changes uncommitted.
- The branch and the commit hash.
