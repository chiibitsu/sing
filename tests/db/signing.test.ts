// The signing rules, tested against the real database.
//
// Each test is one thing a person could try. The tests were written
// before the signing function existed. They were first run afterwards;
// docs/test-evidence says how red was then shown.
//
// Every test except the race runs inside a transaction that is rolled
// back, so it leaves nothing behind. The race saves real rows (it needs
// two connections) and removes them itself.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Client } from "pg";
import { nextValue, splitSigning } from "@/lib/coins";
import {
  actAs,
  connect,
  lastLedgerId,
  ledgerSince,
  newUser,
  profile,
  removeUsers,
  setCoins,
  sign,
  sweep,
  totalCoins,
} from "./helpers";

let db: Client;

beforeAll(async () => {
  db = await connect();
  await sweep(db);
});

afterAll(async () => {
  if (!db) return;
  const left = await sweep(db);
  await db.end();
  // Said out loud in the test output, so the cleanup can be checked.
  console.log(`cleanup: ${left.all} @sing.test users left in the database`);
  expect(left.mine, "this run left test users behind").toBe(0);
});

describe("signing a singer", () => {
  // Everything in here is undone after each test.
  beforeEach(async () => {
    await db.query("begin");
  });
  afterEach(async () => {
    await db.query("rollback");
  });

  it("the worked example: Ana discovers Maya, then Ben outbids Ana", async () => {
    const maya = await newUser(db, "maya");
    const ana = await newUser(db, "ana");
    const ben = await newUser(db, "ben");
    await db.query("update public.profiles set stage_name = 'Maya' where id = $1", [maya]);
    await setCoins(db, ben, 125);
    const everyone = [maya, ana, ben];
    const totalBefore = await totalCoins(db, everyone);

    // Ana pays 100. There is no earlier signer, so it all goes to Maya.
    let mark = await lastLedgerId(db);
    const first = await sign(db, ana, maya, 100);
    expect(first).toEqual({ ok: true, paid: 100, new_value: 125, first: true, singer_name: "Maya" });
    expect((await profile(db, ana)).coins).toBe(0);
    expect(await profile(db, maya)).toEqual({
      coins: 200, value: 125, held_by: ana, last_paid: 100, discovered_by: ana,
    });
    expect(await ledgerSince(db, mark, maya)).toEqual([
      { kind: "signing_fee", from_id: ana, to_id: maya, amount: 100 },
    ]);

    // Ben pays 125. Ana gets her 100 back plus 12. Maya gets 13.
    mark = await lastLedgerId(db);
    const second = await sign(db, ben, maya, 125);
    expect(second).toEqual({ ok: true, paid: 125, new_value: 157, first: false, singer_name: "Maya" });
    expect((await profile(db, ana)).coins).toBe(112);
    expect((await profile(db, ben)).coins).toBe(0);
    expect(await profile(db, maya)).toEqual({
      coins: 213, value: 157, held_by: ben, last_paid: 125, discovered_by: ana, // still Ana, for good
    });
    expect(await ledgerSince(db, mark, maya)).toEqual([
      { kind: "refund", from_id: ben, to_id: ana, amount: 100 },
      { kind: "rise_share", from_id: ben, to_id: ana, amount: 12 },
      { kind: "signing_fee", from_id: ben, to_id: maya, amount: 13 },
    ]);

    // Coins only moved between people.
    expect(await totalCoins(db, everyone)).toBe(totalBefore);
  });

  it("1. you cannot sign yourself", async () => {
    const me = await newUser(db, "self");
    const answer = await sign(db, me, me, 100);
    expect(answer).toMatchObject({ ok: false, code: "self" });
    expect(await profile(db, me)).toMatchObject({ coins: 100, value: 100, held_by: null });
  });

  it("2. you cannot re-sign someone you already hold", async () => {
    const singer = await newUser(db, "singer");
    const me = await newUser(db, "holder");
    await setCoins(db, me, 1000);
    expect(await sign(db, me, singer, 100)).toMatchObject({ ok: true });
    await setCoins(db, me, 900); // same coins; clears the 5-second wait

    const again = await sign(db, me, singer, 125);
    expect(again).toMatchObject({ ok: false, code: "already_yours" });
    expect((await profile(db, me)).coins).toBe(900);
    expect(await profile(db, singer)).toMatchObject({ value: 125, held_by: me, coins: 200 });
  });

  it("3. you cannot spend more coins than you have, and you are told how many more you need", async () => {
    const singer = await newUser(db, "singer");
    const me = await newUser(db, "short");
    await db.query("update public.profiles set value = 131 where id = $1", [singer]);

    const answer = await sign(db, me, singer, 131); // I have 100
    expect(answer).toMatchObject({ ok: false, code: "short", need: 31 });
    expect((await profile(db, me)).coins).toBe(100);
    expect(await profile(db, singer)).toMatchObject({ coins: 100, value: 131, held_by: null });
  });

  it("4. you cannot sign faster than once every 5 seconds", async () => {
    const one = await newUser(db, "singer-one");
    const two = await newUser(db, "singer-two");
    const me = await newUser(db, "fast");
    await setCoins(db, me, 1000);

    expect(await sign(db, me, one, 100)).toMatchObject({ ok: true });
    const tooSoon = await sign(db, me, two, 100);
    expect(tooSoon).toMatchObject({ ok: false, code: "too_fast" });
    expect((await profile(db, me)).coins).toBe(900);
    expect(await profile(db, two)).toMatchObject({ coins: 100, value: 100, held_by: null });

    // Six seconds later it works again.
    await db.query(
      "update public.profiles set last_signed_at = last_signed_at - interval '6 seconds' where id = $1",
      [me],
    );
    expect(await sign(db, me, two, 100)).toMatchObject({ ok: true });
  });

  it("5. a signed-in user cannot change their own coins or value directly", async () => {
    const me = await newUser(db, "cheat");
    const attempts = [
      ["update public.profiles set coins = 999999 where id = $1", [me]],
      ["update public.profiles set value = 999999 where id = $1", [me]],
      ["update public.profiles set held_by = null, discovered_by = null where id = $1", [me]],
      ["insert into public.ledger (kind, to_id, singer_id, amount) values ('join', $1, $1, 999999)", [me]],
    ] as const;
    for (const [sql, params] of attempts) {
      // Either the database refuses outright, or it changes no rows.
      const changed = await actAs(db, me, async () => (await db.query(sql, [...params])).rowCount)
        .catch((error: { code?: string }) => {
          expect(error.code, sql).toBe("42501"); // "permission denied"
          return 0;
        });
      expect(changed, sql).toBe(0);
    }
    expect(await profile(db, me)).toMatchObject({ coins: 100, value: 100 });
  });

  it("6. a made-up price is not charged, and the answer says the real price", async () => {
    const singer = await newUser(db, "singer");
    const me = await newUser(db, "liar");
    await setCoins(db, me, 1000);

    for (const madeUp of [1, 0, -50, 99, 500]) {
      const answer = await sign(db, me, singer, madeUp);
      expect(answer, `price ${madeUp}`).toMatchObject({ ok: false, code: "price_changed", price: 100 });
    }
    expect((await profile(db, me)).coins).toBe(1000);
    expect(await profile(db, singer)).toMatchObject({ coins: 100, value: 100, held_by: null });
  });

  it("7. the clip reward is paid once, however many times it is claimed", async () => {
    const me = await newUser(db, "clip");
    const path = `${me}/clip.mp4`;
    // The reward needs a real file record in the "clips" storage bucket.
    await db.query("insert into storage.objects (bucket_id, name) values ('clips', $1)", [path]);

    const claim = () =>
      actAs(db, me, async () => (await db.query("select public.register_clip($1) as a", [path])).rows[0].a);
    expect(await claim()).toEqual({ ok: true, reward: 365 });
    expect(await claim()).toEqual({ ok: true, reward: 0 });
    expect((await profile(db, me)).coins).toBe(100 + 365);
    const paid = await db.query(
      "select count(*) as n from public.ledger where to_id = $1 and kind = 'first_clip'",
      [me],
    );
    expect(Number(paid.rows[0].n)).toBe(1);
  });

  it("7b. your storage folder holds one clip file at a time, and never someone else's", async () => {
    const me = await newUser(db, "one-file");
    const other = await newUser(db, "one-file-other");
    const add = (name: string) =>
      actAs(db, me, async () => {
        await db.query("insert into storage.objects (bucket_id, name) values ('clips', $1)", [name]);
      });
    await add(`${me}/first.mp4`);
    await expect(add(`${me}/second.mp4`)).rejects.toThrow(/row-level security/);
    await expect(add(`${other}/sneaky.mp4`)).rejects.toThrow(/row-level security/);
  });

  it("7c. you can add and see your own cover picture, and nobody else's", async () => {
    const me = await newUser(db, "cover");
    const other = await newUser(db, "cover-other");
    const add = (name: string) =>
      actAs(db, me, async () => {
        await db.query("insert into storage.objects (bucket_id, name) values ('covers', $1)", [name]);
      });
    // The one allowed file goes in.
    await add(`${me}/cover.jpg`);
    // Any other name, any other folder: refused.
    await expect(add(`${me}/second.jpg`)).rejects.toThrow(/row-level security/);
    await expect(add(`${other}/cover.jpg`)).rejects.toThrow(/row-level security/);
    // You can see your own cover file and not someone else's.
    await db.query("insert into storage.objects (bucket_id, name) values ('covers', $1)", [`${other}/cover.jpg`]);
    const seen = await actAs(db, me, async () =>
      (await db.query("select name from storage.objects where bucket_id = 'covers' order by name")).rows.map(
        (row) => row.name as string,
      ),
    );
    expect(seen).toEqual([`${me}/cover.jpg`]);
    // Removing goes through the storage service, and the database refuses a
    // direct delete from a test. So the remove rule is checked by its
    // wording: it must cover exactly the files the "see" rule covers.
    const rules = await db.query(
      `select policyname, qual from pg_policies
       where schemaname = 'storage' and tablename = 'objects'
         and policyname in ('Singers see their own cover file', 'Singers remove their own cover')`,
    );
    expect(rules.rows).toHaveLength(2);
    expect(rules.rows[0].qual).toBe(rules.rows[1].qual);
    expect(rules.rows[0].qual).toMatch(/covers/);
    expect(rules.rows[0].qual).toMatch(/cover\.jpg/);
    // A cover never counts as a clip: the clip folder rule is untouched.
    await actAs(db, me, async () => {
      await db.query("insert into storage.objects (bucket_id, name) values ('clips', $1)", [`${me}/clip.mp4`]);
    });
  });

  it("8. the profile reward is paid once, however many times it is claimed", async () => {
    const me = await newUser(db, "profile");
    const claim = () =>
      actAs(db, me, async () =>
        (await db.query("select public.complete_profile('Test Singer', 'Manila') as a")).rows[0].a,
      );
    expect(await claim()).toEqual({ ok: true, reward: 150 });
    expect(await claim()).toEqual({ ok: true, reward: 0 });
    expect((await profile(db, me)).coins).toBe(100 + 150);
    const paid = await db.query(
      "select count(*) as n from public.ledger where to_id = $1 and kind = 'profile'",
      [me],
    );
    expect(Number(paid.rows[0].n)).toBe(1);
  });

  it("9. you cannot delete someone else's clip", async () => {
    const owner = await newUser(db, "clip-owner");
    const me = await newUser(db, "clip-thief");
    await db.query("insert into public.clips (owner, path) values ($1, $2)", [owner, `${owner}/clip.mp4`]);

    const removed = await actAs(db, me, async () =>
      (await db.query("delete from public.clips where owner = $1", [owner])).rowCount,
    ).catch((error: { code?: string }) => {
      expect(error.code).toBe("42501"); // "permission denied"
      return 0;
    });
    expect(removed).toBe(0);

    // The app's own delete only ever removes the caller's clip.
    const own = await actAs(db, me, async () =>
      (await db.query("select public.delete_clip() as a")).rows[0].a,
    );
    expect(own).toMatchObject({ ok: false, code: "no_clip" });

    const still = await db.query("select count(*) as n from public.clips where owner = $1", [owner]);
    expect(Number(still.rows[0].n)).toBe(1);
  });

  it("10. you cannot sign while logged out", async () => {
    const singer = await newUser(db, "singer");

    // A logged-out visitor is not even allowed to call the function.
    const loggedOut = await sign(db, "anon", singer, 100).catch((error: { code?: string }) => error);
    if ("ok" in loggedOut) {
      expect(loggedOut).toMatchObject({ ok: false, code: "not_signed_in" });
    } else {
      expect(loggedOut.code).toBe("42501"); // "permission denied"
    }

    // A session with no user in it is told to sign in.
    expect(await sign(db, "nobody", singer, 100)).toMatchObject({ ok: false, code: "not_signed_in" });
    expect(await profile(db, singer)).toMatchObject({ coins: 100, value: 100, held_by: null });
  });

  it("a singer who does not exist cannot be signed", async () => {
    const me = await newUser(db, "lost");
    const answer = await sign(db, me, "00000000-0000-4000-8000-000000000000", 100);
    expect(answer).toMatchObject({ ok: false, code: "no_singer" });
    expect((await profile(db, me)).coins).toBe(100);
  });

  it("every signing writes ledger rows that add up to the price, and the database agrees with lib/coins.ts over a chain of signings", async () => {
    const singer = await newUser(db, "chain-singer");
    const signers = [await newUser(db, "chain-a"), await newUser(db, "chain-b"), await newUser(db, "chain-c")];
    const everyone = [singer, ...signers];
    // What the TypeScript maths says everyone should have.
    const expected = new Map<string, number>([[singer, 100]]);
    for (const id of signers) {
      await setCoins(db, id, 1_000_000);
      expected.set(id, 1_000_000);
    }
    const totalBefore = await totalCoins(db, everyone);

    let price = 100;
    let lastPaid: number | null = null;
    let holder: string | null = null;
    for (let round = 0; round < 18; round++) {
      const signer = signers[round % signers.length];
      await db.query("update public.profiles set last_signed_at = null where id = $1", [signer]);
      const mark = await lastLedgerId(db);

      const answer = await sign(db, signer, singer, price);
      const split = splitSigning(price, lastPaid);
      expect(answer, `round ${round}`).toMatchObject({
        ok: true, paid: price, new_value: nextValue(price), first: round === 0,
      });

      expected.set(signer, expected.get(signer)! - price);
      expected.set(singer, expected.get(singer)! + split.toSinger);
      if (holder) expected.set(holder, expected.get(holder)! + split.toPrevious);
      for (const id of everyone) {
        expect((await profile(db, id)).coins, `round ${round}`).toBe(expected.get(id));
      }

      const rows = await ledgerSince(db, mark, singer);
      expect(rows.reduce((sum, row) => sum + row.amount, 0), `round ${round}`).toBe(price);
      expect(rows.every((row) => row.from_id === signer)).toBe(true);
      const toSinger = rows.filter((row) => row.to_id === singer).reduce((s, r) => s + r.amount, 0);
      const toPrevious = rows.filter((row) => row.to_id === holder).reduce((s, r) => s + r.amount, 0);
      expect({ toPrevious, toSinger }).toEqual(split);

      holder = signer;
      lastPaid = price;
      price = nextValue(price);
      expect(await profile(db, singer)).toMatchObject({
        value: price, held_by: holder, last_paid: lastPaid, discovered_by: signers[0],
      });
    }
    expect(await totalCoins(db, everyone)).toBe(totalBefore);
  });
});

describe("the race", () => {
  it("11. two signings of the same singer at the same moment, 20 times: one winner each time, no coins made or lost", async () => {
    const one = await connect();
    const two = await connect();
    const saved: string[] = [];
    try {
      // These rows are really saved, so both connections can see them.
      for (const label of ["race-singer", "race-holder", "race-a", "race-b"]) {
        saved.push(await newUser(db, label));
      }
      const [singer, holder, a, b] = saved;

      // One side of the race: its own connection, its own transaction.
      const fire = async (conn: Client, who: string, price: number) => {
        await conn.query("begin");
        try {
          const answer = await sign(conn, who, singer, price);
          await conn.query("commit");
          return answer;
        } catch (error) {
          await conn.query("rollback");
          throw error;
        }
      };

      for (let round = 0; round < 20; round++) {
        // Start each round fresh: an unsigned singer worth 100.
        await db.query(
          `update public.profiles
           set value = 100, held_by = null, last_paid = null, discovered_by = null
           where id = $1`,
          [singer],
        );
        for (const id of saved) await setCoins(db, id, 1000);
        let price = 100;
        // Every other round there is already a holder to pay back.
        if (round % 2 === 1) {
          expect(await fire(db, holder, price)).toMatchObject({ ok: true });
          price = nextValue(price);
        }

        const totalBefore = await totalCoins(db, saved);
        const mark = await lastLedgerId(db);

        const [answerA, answerB] = await Promise.all([fire(one, a, price), fire(two, b, price)]);

        const winners = [answerA, answerB].filter((answer) => answer.ok);
        expect(winners.length, `round ${round}: exactly one winner`).toBe(1);
        const aWon = answerA.ok;
        const [winner, loser] = aWon ? [a, b] : [b, a];
        const lost = aWon ? answerB : answerA;

        // The loser is told, with the new price, and keeps every coin.
        expect(lost, `round ${round}`).toMatchObject({ ok: false, code: "beaten", price: nextValue(price) });
        expect((await profile(db, loser)).coins, `round ${round}: loser untouched`).toBe(1000);
        expect((await profile(db, winner)).coins, `round ${round}`).toBe(1000 - price);
        expect(await profile(db, singer)).toMatchObject({ held_by: winner, value: nextValue(price) });

        // No coins made or lost, and the ledger shows one signing only.
        expect(await totalCoins(db, saved), `round ${round}: coins conserved`).toBe(totalBefore);
        const rows = await ledgerSince(db, mark, singer);
        expect(rows.reduce((sum, row) => sum + row.amount, 0), `round ${round}`).toBe(price);
        expect(rows.every((row) => row.from_id === winner)).toBe(true);
      }
    } finally {
      await one.query("rollback").catch(() => {});
      await two.query("rollback").catch(() => {});
      await db.query("rollback").catch(() => {});
      await removeUsers(db, saved);
      await one.end();
      await two.end();
    }
  }, 180_000);

  // The test above fires both signings together, but cannot prove they
  // overlapped. This one can: the first signing is held open, the second is
  // seen waiting in the database's own lock list, and only then is the
  // first one saved.
  it("11b. a signing that arrives while another is still in flight waits, then loses without being charged", async () => {
    const one = await connect();
    const two = await connect();
    const saved: string[] = [];
    try {
      for (const label of ["wait-singer", "wait-a", "wait-b"]) {
        saved.push(await newUser(db, label));
      }
      const [singer, a, b] = saved;
      for (const id of saved) await setCoins(db, id, 1000);
      const totalBefore = await totalCoins(db, saved);

      // A signs, and does not save yet.
      await one.query("begin");
      expect(await sign(one, a, singer, 100)).toMatchObject({ ok: true, paid: 100 });

      // B tries at the same price while A is still in flight.
      await two.query("begin");
      const pending = sign(two, b, singer, 100);

      // Proof that B is really waiting on A: the database lists a lock
      // request for the signing lock (615) that has not been granted.
      let waiting = 0;
      for (let tries = 0; tries < 50 && waiting === 0; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const { rows } = await db.query(
          `select count(*)::int as n from pg_locks
           where locktype = 'advisory' and objid = 615 and not granted`,
        );
        waiting = rows[0].n;
      }
      expect(waiting, "the second signing is waiting for the first").toBe(1);

      // A saves. Only now can B go on, and B finds the price has moved.
      await one.query("commit");
      const lost = await pending;
      await two.query("commit");

      expect(lost).toMatchObject({ ok: false, code: "beaten", price: nextValue(100) });
      expect((await profile(db, b)).coins, "the loser keeps every coin").toBe(1000);
      expect((await profile(db, a)).coins).toBe(900);
      expect(await profile(db, singer)).toMatchObject({ held_by: a, value: nextValue(100) });
      expect(await totalCoins(db, saved), "coins conserved").toBe(totalBefore);
    } finally {
      await one.query("rollback").catch(() => {});
      await two.query("rollback").catch(() => {});
      await db.query("rollback").catch(() => {});
      await removeUsers(db, saved);
      await one.end();
      await two.end();
    }
  }, 60_000);
});
