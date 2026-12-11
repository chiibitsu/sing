# Sign my Singer ~ SSK and Build Plan

Version 1.3.0. Written before the clock. This file is the first commit of the repo, unchanged, so you can see exactly what was decided before the two hours began.

SSK is my own framework. I made it to bridge the gap between ideas and shipping. It has three parts: a Story (what the end looks like), Sentences (what must be true, tested after the build) and Keys (what the build needs from me).

## What I did before the clock

On client work, what to build is co-created with the client, and the time that takes differs per client. So I treated this assignment like I was handed a brief. The build is the part with a deadline. I read this take-home as an engineering test, so I kept the two hours for engineering: building, checking and breaking. Everything I decided beforehand is in this file. No code, no repo and no project on any service existed before the first commit. The one thing I bring in is two public check tools of my own, named under Checks. The first commit is made at the moment the clock starts.

## 1. The brief

Build a small full-stack product around something I'm passionate about. Real sign-up and sign-in. Several meaningful interactions, beyond one happy path. Non-trivial logic. Deployed and usable. TypeScript. Two hours, with commits as I work. A README that says what works, what doesn't, and how to run it. Then a 5-minute video in my own voice showing the deployed product, and a submission with the repo, the live link and the video.

## 2. Story

A frustrated or wannabe singer posts a clip, gets discovered in their own city, and raises their discovery value every time someone signs them.

### Who it's for, and the intent

- **Singers** who love singing and want to be paid for it.
- **Scouts** who want to be the one who spotted a singer first.
- **Intent:** help talented singers get paid, while everyone has fun and something to flex.
- **Top values:** fun, delight and talent.
- **Standard:** an MDP, a minimum delightful product.

## 3. Sentences

Each one is tested after the build.

1. Without signing in, I can see what Sign my Singer is, watch clips and see the singers board.
2. I can sign up with my own email, confirm it, sign in and sign out. When I come back, my coins, clip and roster are still there.
3. Onboarding pays me once per step: 100 for joining, 150 for my profile (stage name, location, optional "book me" line), 365 for my first clip. I start at a value of 100.
4. I can upload a clip of up to 30 seconds and delete it. To change a clip, I delete it and upload a new one.
5. I can sign a singer by paying their current price. Their value rises 25% and they're signed to me. A singer with no clip yet can still be signed.
6. On a first signing, the fee goes to the singer and I'm their "discovered by" for good. An unsigned singer says "Discover me first".
7. When I'm outbid, I get back what I paid plus half the rise. The singer gets the rest, including the odd coin.
8. If two people sign the same singer at the same moment, one wins, the other is told, and no coins go missing. If the price changed before my signing landed, I'm not charged; I'm shown the new price.
9. I can't sign myself, re-sign someone I already hold, spend more than I have, or sign faster than once every 5 seconds.
10. I can't change my own coins or value from the browser. The server works out every price.
11. Every coin move is recorded in a ledger.
12. I can see a board of singers ranked by value, each showing their location.
13. Every action tells me what happened, in plain words.

### The rules, in numbers

| Rule | Value |
|---|---|
| Starting value of every singer | 100 coins |
| Coins for joining | 100 |
| Coins for completing your profile | 150 |
| Coins for your first clip | 365 |
| Rise each time a singer is signed | 25%, rounded up to whole coins (in favor of the singer) |
| Clip length | up to 30 seconds |
| Signing limit | one signing every 5 seconds per person |

Coins are play money. They can't be bought or cashed out.

**One signing, worked through.** Maya is worth 100. Ana signs her first.

1. Ana pays 100. There's no earlier signer, so the 100 goes to Maya.
2. Maya is now worth 125. Ana is her "discovered by" for good.
3. Ben signs Maya for 125. The rise is 25. Ana gets back her 100, plus 12. Maya gets 13, because the odd coin goes to the singer.
4. Maya is now worth 157 (156.25, rounded up) and is signed to Ben.

Every signing moves coins between people. None are created and none disappear.

### The non-trivial logic

The brief asks for it, so here is where it lives:

- **The signing step.** One action moves coins between three people (the new signer, the outbid signer and the singer), raises a price, changes who holds the singer, and writes a ledger row. It all happens or none of it does.
- **The race.** Two people can sign the same singer at the same moment. Exactly one wins, and the loser's coins are untouched.
- **Coin conservation.** Every signing leaves the total number of coins unchanged, including when a rise doesn't split evenly.
- **The rules.** No self-signing, no re-signing, no overspending, one signing every 5 seconds, and rewards that pay only once.
- **Who decides.** The browser never sets a price or a balance. The server does, and the database refuses direct edits. The browser only says what price it saw, so nobody is charged a price they didn't agree to.
- **The scouts ranking** (a Should). A scout's score is how far their discoveries have risen since they found them.

### MoSCoW Prioritization

| | Feature |
|---|---|
| **Must** | Sentences 1 to 13 |
| **Must** | Songbook intro on the front page, as plain text cards. Functional first |
| **Must** | Checks on every push, tests on signing, deployed, README |
| **Should** | Record video in the browser |
| **Should** | The cover line rotates through jobs |
| **Should** | Scouts board, ranked by how far each scout's discoveries have risen |
| **Should** | The app on its own web address |
| **Should** | Replace a clip in one step |
| **Could** | Audio-only clips (250 coins; upgrading to video pays the extra 115) |
| **Could** | Location filter on the singers board |
| **Could** | Public signing history on each profile |
| **Could** | Songbook styling and a page-flip animation |
| **Could** | Invite a friend (15 coins each; first clip drops to 350) |
| **Could** | A Telegram message to me when someone joins |
| **Won't** | Real money, in-app bookings, phone verification, daily coin top-ups, moderation tools, password reset, outbid notifications, robot tests of the live site |

If we run behind, Shoulds are cut from the bottom up. If the Musts themselves run over, the cut is decided on the spot. Every cut made during the build is recorded in the changelog as it happens.

**Kano check.** MoSCoW says what ships. Kano asks a different question: what makes people love it? I sorted the same features by my own judgment (a real Kano study surveys users; there are none yet).

| Kind | What it means | Features | Where they sit |
|---|---|---|---|
| **Basics** | Nobody thanks you for them, everybody notices when they're missing | Real sign-up and sign-in. Clips upload and play. Coins are never lost or faked. A message after every action | All Must |
| **Performers** | The better they work, the more people enjoy it | Signing raises a singer's value. Onboarding coins. Singers board. Scouts board. Recording in the browser | The core is Must, the rest Should |
| **Delighters** | Nobody expects them | "Discover me first" and a permanent "discovered by". Both the singer and the outbid scout earn. The songbook intro. The rotating cover line. 0615 | Three are Must, the rest Should or Could |
| **Indifferent** | Few would notice yet | Location filter, with this few players | Could |

What this confirmed: every basic is a Must, and the minimum delightful product has delighters inside the Musts, so delight survives even if every Should is cut.

### UX

**Intuitive means one obvious button per screen, and a visible result after every action,** with microcopy that says it plainly.

**Screens**

1. Front page: songbook intro, then the singers board.
2. Sign up and sign in.
3. Onboarding: three steps, each paying coins.
4. Singer profile: clip, value, "discovered by", sign button.
5. Upload or record a clip.
6. Boards: singers and scouts, as two tabs.

**Songbook intro copy**

| No. | Title | Line |
|---|---|---|
| Cover | Sign my Singer | If I wasn't a ___, I would make a living singing. |
| 0001 | Sing | Post 30 seconds of you singing. |
| 0002 | Get signed | When someone signs you, your value rises and you earn coins. |
| 0003 | Get fought over | When someone outbids your scout, you both earn. |
| 0004 | Discover | Sign a singer first, and your name stays on them for good. |
| 0615 | Your turn | Join and earn coins. Then sing, or sign someone. |

The blank on the cover rotates through common jobs, with the right "a" or "an": an engineer, a recruiter, a nurse, a teacher, an accountant, a call center agent, a founder. It ships first as one fixed job ("an engineer"); the rotation is a Should. It stops for anyone who has asked their device for less motion.

**Microcopy examples**

- Unsigned singer: "Discover me first".
- After signing: "You signed Maya for 125. She's worth 157 now."
- After being outbid, shown the next time you open the app: "You were outbid and made 12 coins. Sign back?"
- Refusals say why: "You need 31 more coins." "Someone just beat you to it." "That's you."

**Behavioural design, in service of the intent**

- **Progress you can see.** Onboarding shows "1 of 3" and pays at each step.
- **The number moves.** When you sign someone, their value ticks up in front of you.
- **Being first.** "Discover me first" invites the first signing.
- **Flex without bragging.** "Discovered by" and your roster speak for you.
- **Outbid is an invitation,** never a punishment. Value only rises.
- **Reciprocity.** I sign newcomers myself, so their first signing is a real person choosing them.
- **Identity.** A stage name makes it theirs.

**Visual direction** (decided during the build): 90s music nostalgia. Cassettes, stickers, the videoke songbook.

## 4. Keys

What the build needs from me, and nothing else:

- A GitHub account for the public repo.
- A Vercel account for the live site.
- A Supabase account for the database, sign-up and clip storage.
- A Resend account, so confirmation emails come from my own domain.
- One DNS record, if the app gets its own web address.
- A Telegram bot token, if join messages are built.

## 5. Build plan

Target: half the time building, half breaking and adjusting.

| Phase | Minutes | What happens | Done when |
|---|---|---|---|
| Foundation | 25 | Repo from the standard Next.js starter, database design for everything, sign-up, first deploy, checks on every push | A stranger can sign up on the live site |
| Parallel build | 30 | Three agents at once, one branch each | Each agent's Sentences pass on its preview |
| Merge and deploy | 5 | Branches merged without squashing, so every commit stays in the history | The live site has all three |
| Break and adjust | 45 | The check lists below, two review rounds, fixes | Every list item has a result |
| README and final commit | 10 | The README, then stop | Last commit by 1 hour 55, with five minutes spare |

**The three agents**

- **Agent A, clips:** upload, playback, delete, then record in the browser, then replace in one step.
- **Agent B, signing:** tests first and failing, then the signing step, the ledger and the rules.
- **Agent C, boards and intro:** songbook intro, singers board, feedback messages, then the scouts board.

While the foundation builds, I do the visual design.

**Reviews, while I test**

- One outside reviewer from a different AI company (Codex) on the signing logic, because one company's models share blind spots. This always runs.
- Five reviewers, one lens each (correctness, spec-conformance, claims-vs-code, security, composition), only if the first hour finishes on time.
- Round one starts at the merge and runs while I break the live site. Round two re-checks only the fixes.
- My usual loop takes three or four rounds. Two fit here. Serious findings are fixed; the rest are listed in the README.

**Commits** every 10 to 15 minutes. No commits after the two hours.

**Versions.** Semantic versioning and a changelog start when the clock starts: one entry per merge.

### Shape of the system

- **App:** Next.js in TypeScript, hosted on Vercel.
- **Sign-in, database and clip storage:** Supabase.
- **Three tables:** profiles (coins, value, location, who holds them, who discovered them), clips, and the ledger of every coin move.
- **Signing:** the server calls one database function with the price the browser saw. The function checks the rules, moves the coins and writes the ledger in one step.

### Checks

| Level | What it is | Here |
|---|---|---|
| 1. Static | Types, lint and build, written fresh. Plus my two public check tools: secret scan, database rules, keys kept off the browser, dependency audit, code scan | Every push |
| 2. Unit | Small pieces of logic alone | The split maths; coins before equal coins after |
| 3. Integration | Logic against a real database | The signing rules below |
| 4. End to end | A robot using the live site | Not in two hours |
| 5. Human | Me, on the live site | The list below |

**My own check tools.** The repo calls two public tools I built before this assignment, each fixed to a commit from before the clock: [gates](https://github.com/Chiibitsu-Labs/gates) and [security-checks](https://github.com/Chiibitsu-Labs/security-checks). None of their code is copied into this repo. If one turns red for a reason that isn't the app and can't be fixed in ten minutes, it is switched off and the cut is logged.

**Proving a check can fail.** The signing tests are written and committed failing on the signing agent's branch, before the signing code exists. Then the code is written and they're committed passing. The history shows red, then green.

**Where the database tests run.** Against the project's own database. Each test undoes its own changes.

**Automatic, against the database**

1. Sign yourself.
2. Re-sign someone you already hold.
3. Spend more coins than you have.
4. Sign faster than once every 5 seconds.
5. Change your own coins or value from the browser.
6. Send a made-up price.
7. Claim the clip reward twice.
8. Claim an onboarding step twice.
9. Delete someone else's clip.
10. Sign while logged out.
11. Two signings at the same moment, fired 20 times, with exactly one winner each time.

**By hand, on the live site**

12. Sign up as a stranger and follow the confirmation link.
13. Sign out, sign in, and check nothing was lost.
14. Upload a two-minute clip, a huge file, and a file that isn't a video.
15. Block the camera.
16. Play a clip recorded in Chrome on Safari and on a phone.

### Evidence for the numbers

I checked the numbers by simulation before the build, with random players as a rough stand-in for real people.

- **The 25% rise** was a judgment between options. At 10% a first profit is 5 coins, too small to feel. At 50% a singer is out of reach after five signings. At 25% six players get about 72 signings.
- **The starting coins** came from my birthday. The simulation only confirmed that 615 leaves room to play.
- **The 5-second limit** changes nothing for humans: it blocked no human attempt in 500 simulated bidding wars. It exists to stop double-clicks and scripts.

The three result files are in `docs/planning-evidence/`. The script that produced them is a planning tool written before the clock, in Python. It is not part of the product and is kept out of this repo; I can share it on request.

### Production first principles

1. Secrets never go in the code.
2. The database refuses what the app shouldn't allow, and the server decides anything involving coins.
3. Every push runs the checks before it ships.
4. The risky logic has automatic tests.
5. Deploy early, and test on the live site.
6. Database changes live in the repo as files.
7. Small commits with plain messages.
8. Every action tells the user what happened, and errors show up in the host's logs.
9. The README says how to run it, what works, what doesn't, and the limits.
10. The app carries a version number and a changelog from the first commit.

## 6. Judgment calls

- **No template, but my own check tools.** I have my own app starter with pre-written code. I wanted every line of app code in this repo to be written inside the two hours, so I started from the standard public starter. For checks, I call two public tools I built earlier, the way anyone would use a linter someone else wrote. Decisions and tools came before the clock; the app's code did not.
- **Fun first.** A bidding war between two real people looks exactly like two fake accounts trading. Any rule that blocks one blocks the fun. I chose the fun.
- **Value only rises.** Losing value when you're sold would punish people for what others did.
- **Play coins only.** No earnings split in real money, and bookings happen offline between real people.
- **One small database function.** The signing step is written in SQL because that is what guarantees one winner in a race. Everything else is TypeScript.
- **The numbers.** I simulated to optimise for the intent, which is fun: enough signings to play with, jumps big enough to feel, and nothing that blocks a real person. The results are in `docs/planning-evidence/`.
- **615.** The onboarding coins add up to my birthday.

## 7. Limits

- Fake accounts can pump a singer until their coins run out. Email confirmation slows it; it doesn't stop it.
- Anyone can upload any clip. File type and size are limited, and you can delete your own. Beyond that there is no moderation, which is the same exposure every video app has.
- With few players, the game freezes once prices pass everyone's coins. The fix is a daily coin top-up.

## 8. After the clock

No commits. These are the steps between the last commit and the submission.

- **A reviewer alone still has something to do.** They can sign me, post a clip, and be discovered by me when I sign them back.
- **Real people fill the board.** My family and friends join with their own accounts. No seeded or hardcoded users.
- **I learn the code.** I go through every file until I can explain it and extend it.
- **The app stays awake.** I open it every few days until I hear back.
- **The video.** Five minutes at most, my own voice, on camera, showing the deployed product and why it matters to me. An unlisted YouTube link.
- **Private contributions** are already shown on my GitHub profile.
- **Submission.** The public repo, the live link and the video link.

## Changelog

- **1.0.0** (2026-12-11): first version. Brief, Story, Sentences, Keys and Build Plan, approved before the clock.
- **1.1.0** (2026-12-11): fixes from a blind review against the brief. Added the video and submission to the brief, the price guard on signing, location on the board, the shape of the system, where tests run, and an After the clock section. Corrected the evidence claims, the time budget and the template reasoning.
- **1.2.0** (2026-12-11): rulings after the blind review. Songbook starts as plain text cards. Codex always reviews the signing logic; the five lenses run only if the first hour is on time. Only simulation results go in the repo. Added how the numbers were chosen to the judgment calls, the cut order for Musts, and that cuts are logged as they happen.
- **1.2.1** (2026-12-11): my wording, the morning of the build. New first heading and opening sentences on what I did before the clock. New cover line with a rotating job, added as a Should.
- **1.2.2** (2026-12-11): kept it small. The brief says small, so "replace a clip" moved from Must to Should; delete and upload again does the same job.
- **1.2.3** (2026-12-11): added a Kano check under the MoSCoW list. No priorities changed.
- **1.2.4** (2026-12-11): said that SSK is my own framework and why I made it.
- **1.3.0** (2026-12-11): checks now call my two public tools, gates and security-checks, instead of rebuilding them. Types, lint and build are still written fresh. No app code comes from before the clock.
