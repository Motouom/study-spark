import { readFileSync } from "node:fs";
const sql = readFileSync("supabase/migrations/20261216190000_atomic_fapshi.sql", "utf8")
  .replaceAll("public.", "pg_temp.")
  .replaceAll("auth.uid()", "pg_temp.fixture_uid()")
  .replace(/^(?:grant|revoke) .+$/gm, "");
console.log(readFileSync("supabase/tests/fapshi.sql", "utf8").replace("-- MIGRATION", () => sql));
