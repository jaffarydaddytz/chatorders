import "dotenv/config";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { createHmac, timingSafeEqual } from "node:crypto";
import pg from "pg";
import { resolve } from "node:path";
import { receive, runOne } from "./store.js";
import { providers } from "./providers.js";
const e = process.env,
  app = express(),
  live = e.LIVE === "true",
  dbDemo = e.DB_DEMO === "true";
if (live && dbDemo)
  throw Error(
    "Use separate databases and deployments for demo and live traffic",
  );
if ((live || dbDemo) && !e.DATABASE_URL) throw Error("Missing DATABASE_URL");
const pool = new pg.Pool({ connectionString: e.DATABASE_URL, max: 10 });
pool.on("error", () => console.error("Database connection failed"));
app.disable("x-powered-by");
app.get("/health", async (req, res) => {
  if (live || dbDemo) await pool.query("SELECT 1 FROM orders LIMIT 1");
  res.json({ ok: true });
});
app.get("/api/config", (req, res) => res.json({ dbDemo }));
if (dbDemo)
  app.post(
    "/api/demo",
    rateLimit({ limit: 90, windowMs: 60000 }),
    express.json({ limit: "4kb" }),
    async (req, res) => {
      const { session, event, input } = req.body || {};
      if (
        ![session, event].every(
          (v) => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v),
        ) ||
        typeof input !== "string" ||
        !input.trim() ||
        input.length > 300
      )
        return res.sendStatus(400);
      res.json(
        await receive(
          pool,
          "demo:" + session,
          "demo:" + session + event,
          input,
          true,
        ),
      );
    },
  );
if (live) {
  for (const key of "APP_SECRET VERIFY_TOKEN GRAPH_VERSION PHONE_NUMBER_ID WHATSAPP_TOKEN SHEET_ID GOOGLE_APPLICATION_CREDENTIALS SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS MAIL_FROM SALES_EMAIL BUSINESS_NAME".split(
    " ",
  ))
    if (!e[key]) throw Error("Missing " + key);
  app.get("/webhook", (req, res) => {
    const q = req.query;
    if (
      q["hub.mode"] === "subscribe" &&
      q["hub.verify_token"] === e.VERIFY_TOKEN
    )
      return res.type("text").send(String(q["hub.challenge"]));
    res.sendStatus(403);
  });
  app.post(
    "/webhook",
    express.raw({ type: "application/json", limit: "1mb" }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);
      const expected = Buffer.from(
        "sha256=" +
          createHmac("sha256", e.APP_SECRET).update(req.body).digest("hex"),
      );
      const signature = Buffer.from(req.get("x-hub-signature-256") || "");
      if (
        signature.length !== expected.length ||
        !timingSafeEqual(signature, expected)
      )
        return res.sendStatus(403);
      for (const entry of JSON.parse(req.body).entry || [])
        for (const { value } of entry.changes || []) {
          if (value?.metadata?.phone_number_id !== e.PHONE_NUMBER_ID) continue;
          for (const m of value.messages || [])
            if (m.type === "text" && m.id && m.from)
              await receive(pool, m.from, m.id, m.text.body);
        }
      res.sendStatus(200);
    },
  );
  const send = providers();
  async function worker() {
    let delay = 1000;
    try {
      if (await runOne(pool, send)) delay = 5;
    } catch {
      console.error("Check worker database and schema");
    }
    setTimeout(worker, delay);
  }
  worker();
}
if (process.argv.includes("--dev")) {
  const { createServer } = await import("vite");
  app.use(
    (
      await createServer({
        server: {
          middlewareMode: true,
          fs: {
            deny: [
              "**/.env*",
              "**/*.pem",
              "**/server/**",
              "**/sql/**",
              "**/*credentials*.json",
              "**/.git/**",
            ],
          },
        },
        appType: "spa",
      })
    ).middlewares,
  );
} else {
  app.use(express.static("dist"));
  app.get("/demo", (req, res) => res.sendFile(resolve("dist/index.html")));
}
app.use((err, req, res, next) => {
  console.error("Request failed", err.code || err.status);
  res.sendStatus(err.status || 500);
});
app.listen(
  Number(e.PORT || 3000),
  process.argv.includes("--dev") ? "127.0.0.1" : "0.0.0.0",
  () => console.log("ChatOrders http://localhost:" + (e.PORT || 3000)),
);
