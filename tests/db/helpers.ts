// Helpers for the database tests.
//
// These tests talk to the project's real database, so the rule is:
// leave nothing behind. Most tests do all their work inside one
// transaction and then roll it back, so nothing they did ever existed.
// Only the race test has to save real rows (two connections must see
// each other); it deletes them itself, and a sweep at the end checks.

import { readFileSync } from "node:fs";
import { Client } from "pg";

// The owner keeps the database address outside the repo. It is read here
// and never printed, copied or committed.
const OWNER_ENV_FILE = "/Users/chii/Workbench/sing/.env.local";

// Every test user's email starts with this, so the sweep can find them.
export const RUN = `test-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
let userCount = 0;

function databaseUrl(): string {
  const fromEnv = process.env.DATABASE_URL?.trim();
  if (fromEnv) return fromEnv;
  try {
    for (const line of readFileSync(OWNER_ENV_FILE, "utf8").split(/\r?\n/)) {
      const found = line.match(/^\s*DATABASE_URL\s*=\s*(.*)$/);
      if (found) {
        const value = found[1].trim().replace(/^["']|["']$/g, "");
        if (value) return value;
      }
    }
  } catch {
    // No such file: fall through to the plain-words error below.
  }
  throw new Error(
    "DATABASE_URL is not set, so the database tests cannot run. " +
      "Set it in the environment (CI: the DATABASE_URL secret).",
  );
}

export async function connect(): Promise<Client> {
  const url = databaseUrl();
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const db = new Client({
    // The hosted database uses its own certificate authority, so the
    // connection is encrypted but the chain is not checked here.
    connectionString: url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, ""),
    ssl: local ? undefined : { rejectUnauthorized: false },
  });
  await db.connect();
  return db;
}

// A new test user. Inserting into auth.users fires the app's own trigger,
// which makes the profile and pays the 100 joining coins.
export async function newUser(db: Client, label: string): Promise<string> {
  userCount += 1;
  const email = `${RUN}-${label}-${userCount}@sing.test`;
  const { rows } = await db.query(
    `insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
     values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000',
             'authenticated', 'authenticated', $1, now(), now())
     returning id`,
    [email],
  );
  return rows[0].id as string;
}

// Run `fn` as a signed-in user (their id), as a logged-out visitor
// ("anon"), or as a session with no user in it ("nobody").
// Must be called inside a transaction. If `fn` fails, the database is put
// back to where it was before `fn`, and the error is passed on.
export async function actAs<T>(
  db: Client,
  who: string,
  fn: () => Promise<T>,
): Promise<T> {
  await db.query("savepoint act_as");
  try {
    if (who === "anon") {
      await db.query("set local role anon");
      await db.query("select set_config('request.jwt.claims', '', true)");
    } else {
      await db.query("set local role authenticated");
      const claims = who === "nobody" ? "" : JSON.stringify({ sub: who, role: "authenticated" });
      await db.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    }
    const out = await fn();
    await db.query("reset role");
    await db.query("select set_config('request.jwt.claims', '', true)");
    await db.query("release savepoint act_as");
    return out;
  } catch (error) {
    await db.query("rollback to savepoint act_as");
    throw error;
  }
}

export type SignAnswer = {
  ok: boolean;
  code?: string;
  paid?: number;
  new_value?: number;
  first?: boolean;
  singer_name?: string | null;
  price?: number;
  need?: number;
};

// Sign `singer` as `who`, saying the price the browser saw.
export async function sign(
  db: Client,
  who: string,
  singer: string,
  seenPrice: number,
): Promise<SignAnswer> {
  return actAs(db, who, async () => {
    const { rows } = await db.query(
      "select public.sign_singer($1::uuid, $2::bigint) as answer",
      [singer, seenPrice],
    );
    return rows[0].answer as SignAnswer;
  });
}

export type ProfileRow = {
  coins: number;
  value: number;
  held_by: string | null;
  last_paid: number | null;
  discovered_by: string | null;
};

export async function profile(db: Client, id: string): Promise<ProfileRow> {
  const { rows } = await db.query(
    "select coins, value, held_by, last_paid, discovered_by from public.profiles where id = $1",
    [id],
  );
  const row = rows[0];
  return {
    coins: Number(row.coins),
    value: Number(row.value),
    held_by: row.held_by,
    last_paid: row.last_paid === null ? null : Number(row.last_paid),
    discovered_by: row.discovered_by,
  };
}

export async function totalCoins(db: Client, ids: string[]): Promise<number> {
  const { rows } = await db.query(
    "select coalesce(sum(coins), 0) as total from public.profiles where id = any($1::uuid[])",
    [ids],
  );
  return Number(rows[0].total);
}

// Give a test user coins, and let them sign again straight away.
// Done as the database owner: no signed-in user can do this.
export async function setCoins(db: Client, id: string, coins: number) {
  await db.query(
    "update public.profiles set coins = $2, last_signed_at = null where id = $1",
    [id, coins],
  );
}

export async function lastLedgerId(db: Client): Promise<number> {
  const { rows } = await db.query("select coalesce(max(id), 0) as id from public.ledger");
  return Number(rows[0].id);
}

export type LedgerRow = { kind: string; from_id: string | null; to_id: string | null; amount: number };

// The ledger rows written for one singer since `afterId`, oldest first.
export async function ledgerSince(db: Client, afterId: number, singer: string): Promise<LedgerRow[]> {
  const { rows } = await db.query(
    `select kind, from_id, to_id, amount from public.ledger
     where id > $1 and singer_id = $2 order by id`,
    [afterId, singer],
  );
  return rows.map((r) => ({ ...r, amount: Number(r.amount) }));
}

// Remove saved test users: first the ledger rows that mention them
// (those would otherwise stay, with the names blanked), then the users.
// Profiles and clips go with the user.
export async function removeUsers(db: Client, ids: string[]) {
  if (ids.length === 0) return;
  await db.query(
    `delete from public.ledger
     where from_id = any($1::uuid[]) or to_id = any($1::uuid[]) or singer_id = any($1::uuid[])`,
    [ids],
  );
  await db.query("delete from auth.users where id = any($1::uuid[])", [ids]);
}

// The safety net. Removes anything this run saved, plus test users an
// earlier run left behind if it was stopped half-way (older than 15
// minutes, so a run happening right now is not touched).
// Returns how many @sing.test users are left afterwards.
export async function sweep(db: Client): Promise<{ mine: number; all: number }> {
  const { rows } = await db.query(
    `select id from auth.users
     where email like $1
        or (email like 'test-%@sing.test' and created_at < now() - interval '15 minutes')`,
    [`${RUN}-%@sing.test`],
  );
  await removeUsers(db, rows.map((r) => r.id as string));
  const left = await db.query(
    `select count(*) filter (where email like $1) as mine, count(*) as all_left
     from auth.users where email like '%@sing.test'`,
    [`${RUN}-%@sing.test`],
  );
  return { mine: Number(left.rows[0].mine), all: Number(left.rows[0].all_left) };
}
