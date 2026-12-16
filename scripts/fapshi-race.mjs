// Run in a disposable, freshly initialized test cluster via a local loopback connection.
import pg from "pg";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
if (process.env.PGHOST !== "127.0.0.1" || process.env.PGDATABASE !== "studyspark_simulation")
  throw Error("Use the local test cluster");
const pool = new pg.Pool({ max: 16 });
const sql = (q, args) => pool.query(q, args);
try {
  const file = (p) => readFileSync(p, "utf8");
  await sql(file("supabase/tests/fapshi-fixture.sql"));
  await sql(file("supabase/migrations/20261216190000_atomic_fapshi.sql"));
  await sql(execFileSync(process.execPath, ["scripts/test-fapshi-db.mjs"], { encoding: "utf8" }));
  console.log(
    "Receipt validation, failure rollback, retry, pending, expiry and calendar tests passed",
  );
  const u = crypto.randomUUID();
  await sql("insert into student_profiles(user_id) values($1)", [u]);
  await sql("alter role service_role set statement_timeout='8s'");
  const clients = await Promise.all(Array.from({ length: 12 }, () => pool.connect()));
  try {
    await Promise.all(clients.map((c) => c.query("set role service_role")));
    const orders = await Promise.all(
      clients.map((c, i) =>
        c
          .query("select reserve_fapshi_checkout($1,'monthly',$2) r", [u, "checkout-" + i])
          .then((x) => x.rows[0].r),
      ),
    );
    assert.equal(orders.filter((r) => r.state === "new").length, 1);
    assert.equal(orders.filter((r) => r.state === "busy").length, 11);
    const tx = orders.find((r) => r.state === "new").transaction;
    const settle = (c, t) =>
      c
        .query("select settle_fapshi_payment($1,$2) r", [
          t.id,
          {
            transId: "txn-" + t.external_id,
            externalId: t.external_id,
            amount: 1500,
            status: "SUCCESSFUL",
            userId: u,
          },
        ])
        .then((x) => x.rows[0].r);
    const results = await Promise.all(clients.map((c) => settle(c, tx)));
    assert.equal(results.filter((r) => r.alreadyProcessed).length, 11);
    assert.equal(new Set(results.map((r) => r.premiumUntil)).size, 1);
    assert.equal(
      (await sql("select count(*)::int n from subscriptions where status='active'")).rows[0].n,
      1,
    );
    console.log("12 concurrent reservations, 12 concurrent callbacks, exactly one activation");
    await clients[0].query("set role authenticated");
    await assert.rejects(settle(clients[0], tx), (e) => e.code === "42501");
    await clients[0].query("set role anon");
    await assert.rejects(settle(clients[0], tx), (e) => e.code === "42501");
    console.log("Direct learner and anonymous settlement denied");
  } finally {
    clients.forEach((c) => c.release());
  }
} finally {
  await pool.end();
}
