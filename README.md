# Sign my Singer

A small game where singers post a 30-second clip, get signed by scouts, and earn coins as their value rises.

Live: https://sing.chiibitsu.com (also at https://sing-blush.vercel.app)

Demo video: https://go.chiibitsu.com/sing-demo

## Why I built it

If I can make a living with singing, I will be a singer. Full stop. And yet, passions don't necessarily pay. So that's why I'm passionate about this. This is my wish, which I cannot fulfill without letting my family down. It's what I was given as a talent, and yet I cannot freely do it because it doesn't pay, at least not without a lot of uncertainty.

The story I wrote before the clock: a frustrated or wannabe singer posts a clip, gets discovered in their own city, and raises their discovery value every time someone signs them. The intent is to help talented singers get discovered (and eventually paid), while everyone has fun and something to flex.

## Try it in two minutes

On the live site:

1. Swipe through the songbook on the front page, then press **Sing and be signed** (or **Join** at the top) and sign up with your own email. You get 100 coins.
2. Open the confirmation link in your inbox. Then sign in.
3. Fill in your profile, one question per page: stage name, location, and an optional "book me" line. You get 150 coins, and you can skip and come back.
4. Add a clip: upload a video of up to 30 seconds, or record one in the browser. You get 365 coins.
5. Open **Leaderboard**, pick a singer, and on their page press **Sign me** (or **Discover me first** on a singer nobody holds). You pay the singer's price, their value goes up 25%, and they are signed to you.
6. To get outbid, have someone else sign the same singer. The next time you open the app, the header tells you that you were outbid and how many coins you made.

## What works, what is incomplete

I built this in a timed two hours. These are the plain facts.

**Works**

- Sign up, email confirmation, sign in and sign out. Coins, clip and roster are still there when you come back.
- Password reset by emailed link. Added late, and tested once on the live site.
- A songbook carousel on the front page for visitors, and a three-step onboarding, one question per page, that pays coins once per step.
- Upload, record, play and delete a clip.
- Signing a singer, with the outbid refund and the 25% rise, and a ledger row for every coin move.
- A leaderboard page with two tabs (singers, scouts), singer profiles with "discovered by" and roster, and the outbid notice.
- Plain-words messages after every action and every refusal.
- A share button on every singer's page, and a link preview with the singer's name. Added after the two hours; not yet tried on a real phone.
- A cover picture for shared links: a still taken from the clip when it is added. Added after the two hours; not yet tried on a real phone.

**Incomplete**

This is small but full stack, which is the brief.

- Replacing a clip in one step is cut. You delete and upload again. The changelog logs the cut.
- Password reset was added in the last twenty minutes, after a real person forgot theirs. I tested it once. Opening the emailed link in a different browser from the one that asked for it was not tested, and by design it may send you to sign in instead.
- Clip length (30 seconds) is checked in the browser only. The storage bucket limits size (50 MB) and type (MP4, WebM, MOV), not length.
- Not built, and left as Coulds in the plan: audio-only clips, a location filter on the board, public signing history on each profile, invite a friend, a message to me when someone joins.
- No end-to-end robot tests of the live site. That level was left out on purpose.

## How to run it locally

"Locally" means on your own computer instead of on the live site.

You need Node 20 or newer and a free [Supabase](https://supabase.com) project of your own.

1. Get the code:
   ```bash
   git clone https://github.com/chiibitsu/sing.git
   cd sing
   npm install
   ```
2. Copy the example settings file: `cp .env.example .env.local`
3. In your Supabase project, open Project Settings, then API. Copy the project URL and the publishable key into `.env.local`.
4. Set up the database. In Supabase, open the SQL Editor and run each file in `supabase/migrations`, one at a time, in the order of the numbers in their names. Skip the files ending in `.down.sql`; those undo a step.
5. In Supabase, open Authentication, then URL Configuration. Set the Site URL to `http://localhost:3000` and add `http://localhost:3000/**` as a redirect URL, so confirmation links come back to your computer.
6. Start it: `npm run dev`, then open http://localhost:3000 and join with your own email.

Supabase's built-in emails are limited to a few per hour. That is enough to try it.

Checks:

- `npm run typecheck`
- `npm run lint`
- `npm test` (unit tests, no database needed)
- `npm run test:db` (the signing tests; needs `DATABASE_URL` set to your own project's database address)

CI runs the types, lint, unit tests and build on every push, plus the signing tests against the database and two public check tools of mine.

## How it works

```mermaid
flowchart LR
  B[Browser] --> N[Next.js on Vercel]
  N --> A[Supabase auth]
  N --> P[(Supabase Postgres)]
  B -. clips: upload and play .-> S[Supabase storage]
  N -- signing --> F[sign_singer: one database function]
  F --> P
```

The app is Next.js in TypeScript. Supabase handles sign-in, the database and clip storage. The browser puts a clip straight into the signed-in person's own storage folder, then tells the database about it. Signing goes from the server to one database function.

TypeScript throughout; SQL only for schema, policies and the functions that move coins, with one atomic signing function.

The database has a few small functions in total: the joining coins, the profile and first-clip rewards, delete clip, the outbid-seen marker, and `sign_singer`. The browser can read the tables but cannot write a coin, a value or a price. Every write goes through a function.

**The signing rule, with numbers.** Maya is worth 100. Ana signs her first.

1. Ana pays 100. Nobody held Maya before, so all 100 goes to Maya. Maya is now worth 125, and Ana is "discovered by" for good.
2. Ben signs Maya for 125. The rise is 25. Ana gets her 100 back plus half the rise, rounded down: 112. Maya gets 13, because the odd coin goes to the singer.
3. Maya is now worth 157 (156.25, rounded up) and is signed to Ben.

No coins are made or lost. The browser sends the price it saw. If that is not the real price, nobody is charged and the answer says the real price. The same maths is in `lib/coins.ts`, and a test checks the database agrees with it.

## Checks

The five levels from the plan, and what exists at each:

| Level | What exists |
|---|---|
| 1. Static | Types, lint and build on every push. Two public tools of mine, [gates](https://github.com/Chiibitsu-Labs/gates) and [security-checks](https://github.com/Chiibitsu-Labs/security-checks), called by commit. None of their code is copied here. |
| 2. Unit | 82 tests in `tests/unit`: the rise, the split, coins conserved over a long bidding war, the board ranking, the clip rules, the messages, the share link and the cover picture. |
| 3. Integration | `tests/db/signing.test.ts`: the signing rules against a real database. |
| 4. End to end | Not in two hours. |
| 5. Human | Me, on the live site: the by-hand list below. |

**Automatic break list, 1 to 11.** All pass. 16 database tests pass in total: these 11, plus the worked example, a singer who does not exist, a chain of 18 signings checked against `lib/coins.ts`, test 11b, and test 7b (one clip file per folder). The output of the 15-test run is in `docs/test-evidence/03_green_15_tests.txt`; the 16th was added later and passes in the checks on GitHub.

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

Test 11b came from the outside review: the first race test could not prove the two signings overlapped. 11b holds the first signing open, sees the second one waiting in the database's lock list, then checks it loses without being charged.

**By hand, on the live site, 12 to 16.**

| # | Check | Result |
|---|---|---|
| 12 | Sign up as a stranger and follow the confirmation link | Passed on the live site. Three accounts joined from two email providers: two of them mine, one my husband's. |
| 13 | Sign out, sign in, and check nothing was lost | Passed on the live site, also on a phone |
| 14 | Upload a two-minute clip, a huge file, and a file that is not a video | An 82-second clip was refused. Nothing that is not a video could be uploaded. A real phone video did not fit in the first 25 MB limit, so the limit is now 50 MB. |
| 15 | Block the camera | Taking the camera permission away mid-recording stopped the recording and kept what was already recorded. |
| 16 | Play a clip recorded in Chrome on Safari and on a phone | Works |

**Red, then green, told honestly.** The plan said the signing tests would be seen to fail before the signing code existed. That did not happen. I wrote and committed the tests first, but the database address they need was not ready, so they were first run after the signing function was committed. The history shows tests first, not red first. So I showed red afterwards, on purpose: I removed the signing function, ran the tests (10 failed, 4 passed), put the function back unchanged, and ran them again (14 passed). Both outputs are in `docs/test-evidence/`, and its README tells the same story. Test 11b was added later and made it 15.

## Judgment calls

From the plan:

- **No template, but my own check tools.** I wanted every line of app code written inside the two hours, so I started from the standard public Next.js starter. For checks I call two public tools I built earlier, the way anyone uses a linter someone else wrote.
- **Fun first.** A bidding war between two real people looks exactly like two fake accounts trading. Any rule that blocks one blocks the fun. I chose the fun.
- **Value only rises.** Losing value when you are sold would punish people for what others did.
- **Play coins only.** No real money. Bookings happen offline between real people.
- **One small signing function in SQL.** That is what guarantees one winner in a race.
- **The numbers.** I simulated to optimise for fun: enough signings to play with, jumps big enough to feel, nothing that blocks a real person. The results are in `docs/planning-evidence/`.
- **615.** The onboarding coins add up to my birthday.

Made during the build:

- **One app-wide lock.** Only one signing runs at a time. That is simple and correct at this size. At scale it would need a lock per singer.
- **Free plan, 50 MB clips.** A really good clip of mine did not go through at 50 MB. Raising the limit means a paid storage plan, so I stayed on the free one and said so. Recording in the browser keeps clips small.
- **Open balances and ledger.** Anyone can read coin balances and the ledger, because coins are play money and an open ledger fits a public signing history.

## Limits

- Fake accounts can pump a singer until their coins run out. Email confirmation slows it; it does not stop it.
- Anyone can upload any clip. File type and size are limited, and you can delete your own. There is no moderation.
- With few players, the game freezes once prices pass everyone's coins. The fix would be a daily coin top-up.
- The clip reward pays for any uploaded file, not only a real singing clip.
- A storage folder holds one clip file at a time, but a signed-in person could still upload and delete over and over.
- Clip length is checked in the browser only.
- Clips can be up to 50 MB, the most the storage plan I am on allows. A high-quality phone video can be bigger than that; recording in the browser keeps it small.
- The database tests run against the live database. Each test cleans up after itself, and they briefly hold the signing lock.
- The boards read at most 1000 profiles.

## How I worked

- **Plan first.** The plan is [`docs/sign-my-singer-plan.md`](docs/sign-my-singer-plan.md), the first commit, unchanged. It was blind-reviewed before the clock started.
- **Three agents in parallel**, one branch each: clips, signing, and boards with the intro. The branches were merged without squashing, so every commit stays in the history.
- **Reviews.** Codex, from a different company, reviewed the signing logic. It had no blocking findings, and its note led to test 11b. A five-lens review then found three comments that claimed more than was true, and I fixed them.
- **More agents as the build went on**: one drafted this README, one added unit tests, three reworked the front page, onboarding and background after I tested the live site on a laptop and a phone.
- **Real people, early.** Three accounts joined during the build: two of mine and my husband's. What we found is in the changelog: a 25 MB limit too small for a real phone video, links that gave no sign of a click, and a rule of mine that broke uploads for eight minutes until the database tests caught it.
- **Small commits throughout.** [`CHANGELOG.md`](CHANGELOG.md) logs every cut and every plan miss as it happened.

## Where this goes next

- Replace a clip in one step.
- Test the password reset link from a different browser and device, and fix it if it fails.
- A welcome email.
- A "book me" link or contact on a profile. Today it is a line of text.
- More design work. The front page and onboarding were redone once during the build, from testing on the live site.
- A daily coin top-up, so the game does not freeze.
- A location filter and a public signing history on each profile.

The 615 easter egg: the onboarding coins, 100 + 150 + 365, add up to my birthday, and the last songbook card is number 0615.
