---
name: review-work
description: Review the current work against the conventions, the spec, and the value of its tests, using parallel subagents, then fix what they find.
disable-model-invocation: true
argument-hint: '<spec file or description> [--mutate] [--only <path>...]'
---

# Review work

Reviewers only report. You verify their findings, fix every `must-fix` and `should-fix`, and bring the `question`s to the user.

## 1. Collect the work

`--only` takes the paths to review, up to the next flag or the end of `$ARGUMENTS`; without it, review everything. From the repo root, with `paths` set to those paths or `(.)`:

```sh
paths=(.)
base=$(git merge-base HEAD main)
out="$(git rev-parse --absolute-git-dir)/review"
mkdir -p "$out"
untracked() { git ls-files --others --exclude-standard -z -- "$@" | xargs -0 -r -n1 git diff --binary --no-index /dev/null; }
{ git diff --binary "$base"; untracked .; } > "$out/work.diff" 2>/dev/null
{ git diff --diff-filter=d "$base" -- "${paths[@]}"; untracked "${paths[@]}"; } > "$out/review.diff" 2>/dev/null
echo "$base $out"
```

- `work.diff` holds everything since `main`: commits, staged, unstaged and untracked files. Only the mutation tester uses it, to rebuild the work.
- `review.diff` is what reviewers read: the same changes limited to `paths`, deleted files left out.

The exit status is non-zero whenever untracked files exist; ignore it. If `review.diff` is empty, tell the user there's nothing to review and stop.

## 2. Resolve the spec

From `$ARGUMENTS`, with `--mutate` and `--only <path>...` removed:

- a path to an existing file: the spec is that file
- any other text: the spec is that description, verbatim
- nothing: ask the user for a spec (a one-line description is enough), or whether to skip the spec review

## 3. Dispatch reviewers

In a single message, spawn one `general-purpose` subagent per row, so they run in parallel:

| Reviewer    | Instructions                     | How many                                        |
| ----------- | -------------------------------- | ----------------------------------------------- |
| Conventions | [conventions.md](conventions.md) | one per file in `docs/conventions/*.md`         |
| Spec        | [spec.md](spec.md)               | one, unless the user skipped it                 |
| Tests       | [tests.md](tests.md)             | one                                             |
| Reuse       | [reuse.md](reuse.md)             | one                                             |
| Mutation    | [mutation.md](mutation.md)       | one, only when `$ARGUMENTS` contains `--mutate` |

Give each prompt the absolute path of its instructions file, the absolute path of `review.diff`, the base commit, and its input: the conventions file for a conventions reviewer, the spec path or verbatim description for the spec reviewer, and the absolute path of `work.diff` for the mutation tester. The instructions file carries everything else.

## 4. Verify

Reviewers can be wrong with confidence. For each finding, open the cited code and confirm the problem is real; drop it if not. Merge findings that name the same problem at the same place. This step is done when every finding from every reviewer has been kept, merged or dropped.

## 5. Fix

Fix every kept `must-fix` and `should-fix`, following `docs/conventions`. Leave the `question`s alone; a fix that depends on a question's answer waits with it.

- A fix for a bug, a test gap or a surviving mutant includes a test. Watch it go **red** against the mistake (reapply the mutant or break the code by hand), then restore the code.
- Fixes stay within the reviewed paths, apart from what a fix there forces elsewhere.

This step is done when every `must-fix` and `should-fix` is fixed or waiting on a question, and `pnpm run verify` passes.

## 6. Report

- One line per fix: severity, `path:line`, what changed and the test that proves it.
- If the mutation tester ran, its score before the fixes.
- The spec reviewer's requirement table, with verdicts updated for the fixes.
- Each `question` in the format of [report.md](report.md), along with any fix waiting on it. Weigh each reviewer's `Recommended:` against everything you saw across reviewers and fixes, and keep it or replace it; mark a replacement `(overrides reviewer: <their pick>)`. Never act on a recommendation yourself.
- One line counting dropped findings. Leave the changes uncommitted.
