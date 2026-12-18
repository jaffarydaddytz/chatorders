import "dotenv/config";
import pg from "pg";
import { readFile } from "node:fs/promises";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL first");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(await readFile("sql/001.sql", "utf8"));
  console.log("Schema ready");
} finally {
  await client.end();
}
