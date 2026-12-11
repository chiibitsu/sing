# Test evidence: red, then green

The plan promised the signing tests would be seen to fail before the signing
code existed. During the build that did not happen: the database address the
tests need was not in place yet, so the signing function was committed with
its tests unrun (see the changelog, 0.2.0).

So the proof was made afterwards, on purpose, at 09:20 Manila time on
2026-12-11, before anyone had joined:

1. The signing function was removed from the database.
2. The tests were run: 10 failed, 4 passed. The 10 are every test that signs
   a singer; each fails because the function does not exist. The 4 that pass
   do not involve signing (rewards paid once, no direct edits of coins, no
   deleting someone else's clip).
3. The function was put back, unchanged, from its migration file.
4. The tests were run again: 14 passed.

The two files here are the full output of steps 2 and 4.
After both runs the database held no test users and no ledger rows.
