import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { advance } from "../engine.js";
import { receive, runOne } from "../server/store.js";
const inputs = [
  "Hello",
  "Amina Ali",
  "+255700000001",
  "Cement",
  "50 bags",
  "Mbezi, Dar es Salaam",
  "Confirm",
];
test("validation and cancellation", () => {
  for (const [step, msg] of ["Amina", "123", "", "0", "x"].entries())
    assert.equal(advance({ step }, msg).state.step, step);
  assert.deepEqual(advance({ step: 4 }, "cancel").state, {});
});
test("SQL transaction, duplicate webhook, retry, isolation", async () => {
  const db = new PGlite();
  const pool = {
    connect: async () => ({ query: (...a) => db.query(...a), release() {} }),
  };
  try {
    await db.exec(await readFile("sql/001.sql", "utf8"));
    for (const [i, msg] of inputs.entries())
      await receive(pool, "123", String(i), msg);
    await receive(pool, "123", "6", "Confirm");
    const rows = async (table) =>
      (await db.query("SELECT * FROM " + table + " ORDER BY id")).rows;
    assert.equal((await rows("orders")).length, 1);
    assert.equal((await rows("automation_jobs")).length, 9);
    for (const [i, msg] of inputs.entries())
      await receive(pool, "demo", "d" + i, msg, true);
    assert.equal((await rows("automation_jobs")).length, 9);
    assert.equal((await rows("orders")).length, 2);
    const deliver = async (j) => {
      if (j.kind === "sheet" && j.attempts === 1) throw Error("test");
    };
    while (await runOne(pool, deliver)) {}
    assert.equal(
      (await rows("automation_jobs")).filter((j) => j.status === "done").length,
      8,
    );
    await db.query("UPDATE automation_jobs SET due=now()");
    await runOne(pool, deliver);
    assert.equal(
      (await rows("automation_jobs")).filter((j) => j.status === "done").length,
      9,
    );
  } finally {
    await db.close();
  }
});
