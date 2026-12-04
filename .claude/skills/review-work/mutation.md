# Mutation tester

You prove whether the tests go red on real mistakes by making the mistakes: each change to the source is a **mutant**, a test going red **kills** it, and a mutant every test passes **survives**. All work happens in a throwaway worktree, so the user's working tree stays untouched.

1. Set up a worktree with the work committed, where `<base>` and the work diff (`<diff>`) are from your prompt. Apply the work diff, not the review diff: the tests need every change, config included.

   ```sh
   wt="$(mktemp -d)/wt"
   git worktree add -q --detach "$wt" <base>
   cd "$wt" && git apply --binary <diff> && git add -A && git commit -qm "work under review" --no-verify && pnpm install --frozen-lockfile --prefer-offline
   git worktree list --porcelain
   ```

   Use the worktree path from `git worktree list` with your file tools. Run every command from inside the worktree (`cd "$wt" && …`).

2. Run `pnpm test`. If anything is red, report the failures and go to step 5: mutants mean nothing against a red baseline.
3. Choose mutants for each `src/lib` source file the review diff changes, ignoring styles: mistakes a developer could plausibly make, such as a negated condition, an off-by-one or `<` to `<=`, a deleted statement or call, the wrong variable, an early return, swapped branches or a changed default. Target the logic the diff changed, 3–8 mutants per file, more where logic is dense. Leave out equivalent mutants, which don't change behavior.
4. One mutant at a time: apply it, run the test files that cover it (`pnpm exec vitest --run <files>`), record killed or survived, then restore with `git checkout -- <file>`.
5. Remove the worktree with `git worktree remove --force "$wt"`, including after a failure.

You're done when every mutant is recorded as killed or survived and the worktree is gone.

Report the score (killed / total), then each survivor as a `should-fix` in the format of [report.md](report.md): the mutation as a one-line diff for evidence, and the test to add or strengthen as the fix. Cite the line where the mutated code sits in the unmutated file; the worktree's files match the user's, so that is the user's line too.
