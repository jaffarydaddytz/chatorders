import { advance, confirmation } from "../engine.js";
async function transaction(pool, work) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await work(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export function receive(pool, sender, event, input, demo = false) {
  return transaction(pool, async (c) => {
    const q = (sql, ...args) => c.query(sql, args);
    if (
      !(
        await q(
          "INSERT INTO webhook_events VALUES ($1) ON CONFLICT DO NOTHING RETURNING event_id",
          event,
        )
      ).rows.length
    ) {
      return (
        await q(
          "SELECT result FROM webhook_events WHERE event_id=$1 AND owner_id=$2",
          event,
          sender,
        )
      ).rows[0]?.result;
    }
    await q(
      "INSERT INTO customers(sender) VALUES($1) ON CONFLICT DO NOTHING",
      sender,
    );
    await q(
      "INSERT INTO conversations(sender) VALUES($1) ON CONFLICT DO NOTHING",
      sender,
    );
    const { state } = (
      await q(
        "SELECT state FROM conversations WHERE sender=$1 FOR UPDATE",
        sender,
      )
    ).rows[0];
    const r = advance(
      state,
      input,
      demo ? "ABC Supplies" : process.env.BUSINESS_NAME,
    );
    const enqueue = (kind, obj) =>
      q(
        "INSERT INTO automation_jobs(sender,kind,payload) VALUES($1,$2,$3)",
        sender,
        kind,
        JSON.stringify(obj),
      );
    if (r.order) {
      const { id, created_at } = (
        await q(
          "INSERT INTO orders(sender,event_id,details) VALUES($1,$2,$3) RETURNING id,created_at",
          sender,
          event,
          JSON.stringify(r.order),
        )
      ).rows[0];
      r.id = id;
      r.text = confirmation(id);
      if (!demo)
        for (const kind of ["sheet", "email"])
          await enqueue(kind, { id, data: r.order, date: created_at });
    }
    if (!demo) await enqueue("whatsapp", { text: r.text });
    await q(
      "INSERT INTO messages(sender,inbound,reply) VALUES($1,$2,$3)",
      sender,
      input,
      r.text,
    );
    await q(
      "UPDATE conversations SET state=$2,updated=now() WHERE sender=$1",
      sender,
      JSON.stringify(r.state),
    );
    await q(
      "UPDATE webhook_events SET result=$2,owner_id=$3 WHERE event_id=$1",
      event,
      demo ? JSON.stringify(r) : null,
      sender,
    );
    return r;
  });
}
export async function runOne(pool, send) {
  const job = await transaction(
    pool,
    async (c) =>
      (
        await c.query(`
 UPDATE automation_jobs SET due=now()+interval '3 minutes',attempts=attempts+1
 WHERE id=(SELECT j.id FROM automation_jobs j WHERE status='pending' AND due<=now()
 AND (kind!='whatsapp' OR NOT EXISTS(SELECT 1 FROM automation_jobs p WHERE p.sender=j.sender AND p.kind=j.kind AND p.id<j.id AND p.status='pending'))
 ORDER BY due,id LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *`)
      ).rows[0],
  );
  if (!job) return false;
  let status = "done";
  try {
    await send(job);
  } catch (err) {
    status = job.attempts >= 8 ? "failed" : "pending";
    console.error(
      "Delivery",
      job.id,
      job.kind,
      status,
      err.code || err.status || "provider error",
    );
  }
  await transaction(pool, async (c) => {
    const updated = await c.query(
      "UPDATE automation_jobs SET status=$2,due=now()+($3::int * interval '1 second') WHERE id=$1 AND attempts=$4 RETURNING id",
      [job.id, status, Math.min(900, 5 * 2 ** job.attempts), job.attempts],
    );
    if (updated.rows.length)
      await c.query(
        "INSERT INTO automation_logs(job_id,outcome) VALUES ($1,$2)",
        [job.id, status],
      );
  });
  return true;
}
