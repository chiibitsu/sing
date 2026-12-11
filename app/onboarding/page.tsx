import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile-form";
import { CoinCounter } from "@/components/coin-counter";
import { FIRST_CLIP_REWARD, JOIN_REWARD, PROFILE_REWARD } from "@/lib/coins";
import styles from "@/components/onboarding.module.css";

export const metadata = { title: "Get started · Sign my Singer" };

// The pages a new singer walks through, one at a time:
//   welcome            (step 1 of 3)
//   name, from, book   (step 2 of 3: the profile, one question per page)
//   clip               (step 3 of 3)
// The address says which page to show, e.g. /onboarding?step=from.
// With no step in the address, we pick the first thing still to do.
const STEPS = ["welcome", "name", "from", "book", "clip"] as const;
type Step = (typeof STEPS)[number];

// An address can carry a value once or many times. We want one, tidied.
function one(value: string | string[] | undefined): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  return first === undefined ? undefined : first.trim();
}

// Builds /onboarding?step=...&name=...&from=... so answers typed on earlier
// pages travel along to the next one.
function stepHref(step: Step, answers: { name?: string; from?: string } = {}) {
  const query = new URLSearchParams({ step });
  if (answers.name) query.set("name", answers.name);
  if (answers.from) query.set("from", answers.from);
  return `/onboarding?${query.toString()}`;
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user, profile } = await getViewer();
  // Signed out: sign in first.
  if (!user) redirect("/sign-in");
  if (!profile) {
    return (
      <main className={styles.page}>
        <p className="notice-bad">We couldn&apos;t load your account. Sign out and back in.</p>
      </main>
    );
  }

  const params = await searchParams;
  const profileHref = `/singer/${user.id}`;
  const asked = one(params.step);
  const askedStep = STEPS.find((s) => s === asked);

  // No step asked for: everything done goes to the profile, otherwise the
  // first thing still to do.
  if (!askedStep && profile.profile_paid && profile.clip_paid) redirect(profileHref);
  const step: Step = askedStep ?? (profile.profile_paid ? "clip" : "welcome");

  // Answers so far: what was just typed (in the address) wins over what is
  // already saved.
  const name = one(params.name) ?? profile.stage_name ?? "";
  const from = one(params.from) ?? profile.location ?? "";
  const answers = { name, from };

  // Never ask a later question before the earlier ones are answered.
  if ((step === "from" || step === "book") && !name) redirect(stepHref("name", answers));
  if (step === "book" && !from) redirect(stepHref("from", answers));

  if (step === "welcome") {
    return (
      <Shell stepNumber={1} title={`You joined. You earned ${JOIN_REWARD} coins.`} skipHref={profileHref}>
        <CoinCounter from={Math.max(0, profile.coins - JOIN_REWARD)} to={profile.coins} />
        <Link href={stepHref("name")} className="btn">
          Next
        </Link>
      </Shell>
    );
  }

  if (step === "name") {
    return (
      <Shell
        stepNumber={2}
        title={profile.profile_paid ? "Your profile" : `Your profile. Earn ${PROFILE_REWARD} coins.`}
        skipHref={profileHref}
      >
        {/* A plain form: pressing Next opens the next question with this answer in the address. */}
        <form action="/onboarding" method="get" className={styles.panel}>
          <input type="hidden" name="step" value="from" />
          {from ? <input type="hidden" name="from" value={from} /> : null}
          <label className={styles.question}>
            <span className={styles.count}>1 of 3</span>
            <span className={styles.questionLabel}>Stage name</span>
            <input name="name" required maxLength={40} defaultValue={name} className="field" />
          </label>
          <button type="submit" className="btn">
            Next
          </button>
        </form>
      </Shell>
    );
  }

  if (step === "from") {
    return (
      <Shell stepNumber={2} title={`Nice to meet you, ${name}.`} skipHref={profileHref}>
        <form action="/onboarding" method="get" className={styles.panel}>
          <input type="hidden" name="step" value="book" />
          <input type="hidden" name="name" value={name} />
          <label className={styles.question}>
            <span className={styles.count}>2 of 3</span>
            <span className={styles.questionLabel}>Where are you from?</span>
            <input
              name="from"
              required
              maxLength={60}
              defaultValue={from}
              placeholder="City"
              className="field"
            />
          </label>
          <button type="submit" className="btn">
            Next
          </button>
        </form>
      </Shell>
    );
  }

  if (step === "book") {
    return (
      <Shell stepNumber={2} title="Last one. This is optional." skipHref={profileHref}>
        <ProfileForm
          stageName={name}
          location={from}
          bookMe={profile.book_me ?? ""}
          coins={profile.coins}
          firstTime={!profile.profile_paid}
          // After saving: on to the clip, or home to the profile if the clip is done too.
          nextHref={profile.clip_paid ? profileHref : stepHref("clip")}
          fixHref={stepHref("name", answers)}
        />
      </Shell>
    );
  }

  // Step 3 of 3: the first clip.
  return (
    <Shell
      stepNumber={3}
      title={
        profile.clip_paid
          ? "Your clip is posted."
          : `Post 30 seconds of you singing. Earn ${FIRST_CLIP_REWARD} coins.`
      }
      skipHref={profileHref}
    >
      <Link href="/clip" className="btn">
        {profile.clip_paid ? "Manage your clip" : "Add your clip"}
      </Link>
    </Shell>
  );
}

// The frame every step shares: "Step 2 of 3", the heading, the one thing to
// do, and the small "Skip for now" link at the bottom.
function Shell({
  stepNumber,
  title,
  skipHref,
  children,
}: {
  stepNumber: 1 | 2 | 3;
  title: string;
  skipHref: string;
  children: React.ReactNode;
}) {
  return (
    <main className={styles.page}>
      <header>
        <p className={styles.stepLabel}>Step {stepNumber} of 3</p>
        <div className={styles.bars} aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stepNumber ? `${styles.bar} ${styles.barOn}` : styles.bar} />
          ))}
        </div>
      </header>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.panel}>{children}</div>
      {/* Skipping loses nothing: "Get started" brings them back here. */}
      <Link href={skipHref} className={styles.skip}>
        Skip for now
      </Link>
    </main>
  );
}
