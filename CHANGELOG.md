# Changelog

Semantic versioning. One entry per merge. Every cut made during the build is
logged here the moment it happens.

## 0.7.1 (2026-12-22) Covers for clips that were already up

- A clip added before covers existed had none, so its shared link showed
  the plain picture. Now, the first time its owner opens their clip page,
  the cover is made from the clip that is already up. No deleting, no
  adding again. It says so once: "Your shared link now shows a picture
  from your clip."
- It only runs when there is no cover at all, and never replaces one.
- **Tested** in a real browser: a still taken from a clip served from
  another site the way storage serves it; nothing, and no crash, when
  reading is not allowed. Live storage was checked to allow the reading.
  **Not tested:** the signed-in page doing it end to end, and a real
  QuickTime clip. A browser that cannot play a clip cannot take its still.

## 0.7.0 (2026-12-22) A cover picture for shared links

- When a singer adds a clip, their browser takes one still from it (one
  second in, so it is not a black first frame) and saves it as their cover.
  A shared profile link shows that cover behind the singer's name.
- Deleting the clip deletes the cover. A cover left behind is never shown.
- If the still cannot be taken, the clip still goes up and the link shows
  the plain picture. Singers who added a clip before this have no cover
  until they add a clip again.
- **Database:** one new migration, a `covers` storage bucket (JPEG, 1 MB)
  where a singer can only add and remove their own one file. Database test
  7c covers it; 17 database tests in total.
- 10 new unit tests (82 in total). **Tested** against a stand-in database
  and storage on my side: the rule (seen failing without the migration,
  then passing), the still taken in a real browser, and the picture.
  **Not tested:** the live database and storage, and a real phone. An
  iPhone is the likeliest place for the still to come back empty.
- **A miss, said plainly:** the first version of test 7c removed a cover
  with a direct database delete. The real database refuses that (only the
  storage service may delete files), so the test failed in the checks while
  my stand-in let it pass. The rule itself was not wrong. The test now
  checks adding, seeing, and that the remove rule matches the see rule.
- **From the outside review (Codex):** an old cover could outlive its clip.
  If removing a cover failed on delete and the next clip's still could not
  be taken, the old cover stayed. The old cover is now cleared before the
  new still is tried, not after.

## 0.6.0 (2026-12-22) Share a singer's profile

- A **Share** button on every singer's page: "Share my profile" on your own,
  "Share this singer" on anyone else's. A phone opens its own share sheet;
  a laptop copies the link and says so; if neither works, the link is shown
  to copy by hand.
- A shared link now shows the singer's name, one line about them, and a
  picture with their name on it, instead of the site's general one.
- 13 new unit tests (72 in total). The button was also driven in a real
  browser against a stand-in database, down each of its paths. **Not tested:**
  the live site, a real phone's share sheet, and how each chat app draws the
  preview.

## 0.5.1 (2026-12-11) Two last results, inside the two hours

- Password reset, tested by hand on the live site: it works.
- Sign out now answers the click at once with "Signing out…".
- The outbid notice is one tidy label: the news on the left, "Got it" on
  the right.

## 0.5.0 (2026-12-11) Final commit of the two hours

- **Password reset added**, after a real person forgot their password during
  the build: a "Forgot your password?" link on sign-in, an emailed link, and
  a new-password page. It was a Won't in the plan. **Not tested end to end**
  before the clock stopped; the checks (types, lint, build) pass.
- Retrying sign-up too fast now says "wait half a minute" instead of the
  untrue "something went wrong on our side".

## 0.4.1 (2026-12-11) Last adjustments from the live site

- The top bar stays at the top while scrolling. On a phone it is two tidy
  lines: the name and coins, then the links.
- The cassette is bigger on a laptop, with a plain handwriting font.
- The job on the cover rolls in from the top.
- My photo sits beside my signed name on the why card.
- Onboarding has one count, "1 of 5" to "5 of 5". Two counts on one page
  were confusing.
- README: no gaps left. Added the 50 MB judgment call (the free storage
  plan's ceiling; a really good clip of mine did not fit).

By hand, on the live site:

- **An outbid between real accounts matched the plan's worked example
  exactly.** A singer worth 125 was signed away: the outbid account got its
  100 back plus 12, the singer got 13, and the singer is now worth 157. The
  outbid notice showed in the top bar.
- A fourth account joined (my cousin).
- Coins held by everyone equal coins paid out as rewards: 1,215. None made,
  none lost.

Password reset was not built at this point; it is a Won't in the plan.

## 0.4.0 (2026-12-11) The front page and onboarding, redone from live feedback

- The front page is a carousel, one songbook card at a time: swipe, arrows,
  or let it move. It opens with the cover, a hook, and my why, signed.
  Everyone sees it, signed in or not.
- Onboarding is one question per page, with "Skip for now" and coins that
  count up when a reward lands.
- The boards moved to their own page with two tabs, linked as "Leaderboard".
- Musical notes and instruments fade in and out in the background.
- A mic favicon and a picture for shared links.
- A failed "Got it" on the outbid notice is logged, not dropped silently.
- Checks no longer cancel each other, so the database tests always finish.
- All 16 database tests pass on GitHub, including the one-file rule (7b).

By-hand results, all on the live site:

- 14: an 82-second clip was refused; nothing that is not a video could be
  uploaded.
- 15: taking the camera permission away mid-recording stopped the recording
  and kept what was recorded.
- 16: a clip recorded in Chrome plays in Safari and on a phone.

## 0.3.1 (2026-12-11) A fix that broke uploads, caught by the tests

- The one-file-per-folder rule in 0.3.0 was wrong: the database refused
  every upload ("infinite recursion detected in policy"). The database tests
  on GitHub caught it. It was live for about eight minutes, from 09:45 to
  09:53 Manila time. The rule now calls a small function of its own, and was
  checked by hand: first file accepted, second refused, someone else's
  folder refused.
- The database tests have more time to finish; from GitHub's servers one of
  them ran past 30 seconds.
- An outside attack on the live database as a logged-out visitor: giving a
  profile coins, writing a ledger row, signing, claiming a reward and
  uploading a file were all refused.

## 0.3.0 (2026-12-11) Fixes from testing on the live site

Found by hand, by me and one other real person, on the live site:

- A real 30-second phone video did not fit in 25 MB. Clips can now be up to
  50 MB.
- Signing back in now lands on your own profile, not on "Get started".
- The header links gave no sign that a click had landed. They now dim and
  show three dots, and every page shows "One moment…" while it loads.

From the security review:

- A storage folder now holds one clip file at a time, so nobody can script
  endless uploads. Covered by database test 7b.

By-hand results so far:

- 12, sign up as a stranger and follow the link: passed, two people.
- 13, sign out, sign in, nothing lost: passed, also on a phone.
- Upload, watch and delete a clip: works end to end.
- Record in the browser, on a phone: works.
- Two real people signed each other: works.
- Still to do: 14 (a two-minute clip, a huge file, a non-video), 15 (block
  the camera), 16 (a Chrome clip on Safari).

## 0.2.3 (2026-12-11) README, more tests, first by-hand result

- The README is written, with gaps left for my own sentences.
- 53 more unit tests: board ranking, clip rules and messages. 59 pass.
- **By-hand check 12 passed on the live site:** two real people signed up
  with their own emails, followed the confirmation link and finished their
  profiles. Checks 13 to 16 are still to do.
- Coulds added during the build, not built: a welcome email, a "book me"
  line that invites a link or contact, and a design and UX rework.

## 0.2.2 (2026-12-11) Design merged, reviews answered

- **Design lane merged:** a cassette look for the intro and header, a sticker
  look for boards, profiles, buttons and forms. Styling only.
- The header's "Join" is a plain link, so the 0615 card has the one button.
- **Outside review (Codex) of the signing logic:** no blocking or should-fix
  findings. It noted the race test did not prove the two signings overlapped,
  so test 11b was added: the first signing is held open, the second is seen
  waiting in the database's lock list, then loses uncharged. 15 tests pass;
  the output is `docs/test-evidence/03_green_15_tests.txt`.
- **Five-lens review, fixed here:** three comments that claimed more than
  was true (tests "seen to fail first", the bucket enforcing clip length,
  a sign button on the board).

## 0.2.1 (2026-12-11) The signing tests, run for real

- All 14 database tests pass against the project's database.
- Red was shown after the fact: the signing function was removed for one
  run (10 failed, 4 passed), then put back (14 passed). Both outputs are in
  `docs/test-evidence/`.
- "Free to sign" became "Sign me": signing always costs coins.

## 0.2.0 (2026-12-11) Three lanes merged

- **Clips:** upload a video of up to 30 seconds, watch it, delete it, or
  record it in the browser with a countdown that stops by itself.
- **Signing:** the signing function, its database tests, the sign button and
  plain-words messages for every refusal.
- **Boards:** the songbook intro, singers board, scouts board, singer
  profiles with rosters, the "you were outbid" notice, and a cover line that
  rotates through jobs (and stops for anyone who asks for less motion).

Not as planned, and said plainly: the signing tests were written and
committed before the signing function, but the database address they need
was not in place yet, so they had not been run when the function was
committed. The history shows tests first, not red first.

## 0.1.0 (2026-12-11) Foundation

- The plan and planning evidence, committed unchanged as the first commit.
- The standard Next.js starter, then: sign-up, sign-in, sign-out, and a
  three-step onboarding that pays coins for the profile step.
- The whole database in one migration: profiles, clips, ledger, clip storage,
  and the functions that are the only way coins move.
- Checks on every push: types, lint, unit tests, build, plus two public check
  tools called by commit (gates and security-checks).

Changed from the starter: turned off its `cacheComponents` setting. Every page
here depends on who is signed in, so there is nothing to cache yet.

Corrected during the foundation: the first migration included a draft of the
signing function. The plan says signing tests come first and fail first, so a
second migration removes the draft. It returns on the signing branch, after
its tests are committed (unrun, as 0.2.0 says).

## Cuts

- **Replace a clip in one step** (a Should, first in the cut order): cut at
  the end of the clips lane. Delete and upload again does the same job.
