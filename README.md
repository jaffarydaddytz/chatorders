# ChatOrders 1.0.0

A WhatsApp sales order demo and single-business automation service. React, Vite, Tailwind, a local shadcn-style Button using Radix Slot and CVA, Lucide, Express and PostgreSQL through pg. No ORM. Rancho and Inter are bundled by Vite. See previews/ for desktop and mobile screenshots.

## Quick start on Windows

Extract the ZIP. Install Node.js 24 with npm. Open PowerShell in the ChatOrders directory containing package.json.

    npm.cmd ci
    npm.cmd run dev

Open http://localhost:3000 and choose Try live demo. Keep the terminal running. Use Ctrl+C to stop. On macOS/Linux use npm in place of npm.cmd. No .env or database is needed for this mode.

Send each line separately using the chat. Use fictional data.

    Hello
    Amina Ali
    +255700000001
    Cement
    50 bags
    Mbezi, Dar es Salaam
    Edit
    4
    60 bags
    Confirm

Expect one highlighted row for 60 bags, a customer receipt, sales email preview and four simulated events. On phones use Sheet, Email and Log. Refresh retains the tab session. Reset demo starts a fresh session. Cancel stops an unfinished order. Restart starts over. Each order has one product and a positive whole quantity with optional unit. It does not validate stock, prices or delivery availability.

## Modes

- Default demo uses browser session storage. No external delivery. The two example rows are fictional.
- Optional PostgreSQL demo uses the same server transaction as live orders with all outbound jobs suppressed. Copy .env.example to .env, set DB_DEMO=true and DATABASE_URL to a dedicated PostgreSQL connection string (Prisma Postgres direct connection works with pg). Run npm run migrate before starting. Reset only changes the browser session. Clear old demo records using a retention policy or recreate the dedicated demo database between trials. Never put real client data into this public endpoint.
- Live mode uses a separate database. Set LIVE=true and DB_DEMO=false. Only signed WhatsApp events trigger real delivery. The website remains a browser-only simulator. Do not use the development server for live traffic.

## Hosting

For a public simulator alone, import the repository as a static Vite project on Vercel using vercel.json, build npm run build, output dist. Keep secrets off this deployment. Alternatively run the Node service below for both pages. Use HTTPS for crypto.randomUUID outside localhost.

For live automation, provision an always-on Node 24 web service with HTTPS, automatic restarts and a managed PostgreSQL database. Use a separate staging environment first. Run npm ci, npm run build, npm run migrate and npm start in order, running the migration once per release before traffic. Set all secrets on the host. It supplies PORT (default 3000). Configure /health as the health check. The SQL in sql/001.sql creates the initial schema and is safe to repeat on the same version. Use a TLS database URL and back up before future schema changes. The background worker runs inside the web process. A sleeping or request-only host will stall retries.

## Live integration checklist

1. Set BUSINESS_NAME and DATABASE_URL. Copy the remaining keys from .env.example. Keep .env and private keys out of Git. Generate a unique random VERIFY_TOKEN, for example with node -e "console.log(require('crypto').randomBytes(32).toString('hex'))".
2. Configure a Meta app with WhatsApp, register the sending number and set PHONE_NUMBER_ID (the ID, not the telephone number), WHATSAPP_TOKEN with messaging access, APP_SECRET and GRAPH_VERSION including the v prefix for your app's supported version. Use the [Meta developer portal](https://developers.facebook.com/). Track credential expiry.
3. Enable the Sheets API in [Google Cloud](https://console.cloud.google.com/), create a service account and mount its JSON as a private file outside this project. Set GOOGLE_APPLICATION_CREDENTIALS to its absolute path. Share a new spreadsheet with the service account as editor. SHEET_ID is the string between /d/ and /edit in its URL. Name the dedicated tab Orders. Set A1:G1 to Order ID, Customer, Phone, Product, Quantity, Address, Received UTC. Preallocate enough rows for the largest database order ID plus one. Each ID maps to a fixed row so retries overwrite only that order. Never sort, move, insert or delete rows in this tab. Use a separate view for sorting. Sequence gaps can leave blank rows. Monitor capacity.
4. Set SMTP_HOST, SMTP_PORT (587 STARTTLS or 465 implicit TLS), SMTP_USER, SMTP_PASS, verified MAIL_FROM and one SALES_EMAIL mailbox or distribution list. Allow outbound SMTP on the host.
5. Start the service. Set Meta's callback to https://YOUR-HOST/webhook with the same verification token. Subscribe the business account and app to messages. Use an allowed test sender to run the sample flow. Verify one row, one sales email and a WhatsApp receipt with the same reference. Confirm actual delivery in each provider before client handover. Only inbound text messages are handled. Free-form replies are intended for active customer conversations. Media, template campaigns and delivery status callbacks are outside the scope.

## HTTP API

| Route | Behavior |
| --- | --- |
| GET / and /demo | Landing page and simulator |
| GET /health | 200 with ok true, checks schema in database modes |
| GET /api/config | Returns the dbDemo flag only |
| POST /api/demo | Database demo only. JSON session and event UUIDs plus input string up to 300 characters. Reuse the same event for retries. Returns state and text, plus order and id on confirmation. Invalid input 400, rate limit 429. |
| GET /webhook | Live subscription handshake using hub.mode, hub.verify_token and hub.challenge |
| POST /webhook | Live Meta JSON with X-Hub-Signature-256 HMAC over original bytes. Invalid signature 403. Successful processing 200. On database failure 500 allows redelivery. |

## Reliability and operations

Webhook IDs are unique. Conversation rows are locked per sender. Orders, replies and queue entries commit together. Jobs use SKIP LOCKED and a three-minute processing lease. Delivery retries back off for up to eight attempts. Provider acceptance does not guarantee inbox delivery. Email or WhatsApp may be repeated after an ambiguous timeout or crash. Monitor pending and failed jobs, alert on stale work and investigate provider records before requeueing. The public log is illustrative and does not expose real records.

    SELECT id, kind, status, attempts, due FROM automation_jobs
    WHERE status <> 'done' ORDER BY due;
    SELECT * FROM automation_logs WHERE job_id = 123 ORDER BY id;

After resolving the cause and checking for previous delivery, requeue only the affected job by replacing 123 below.

    UPDATE automation_jobs SET attempts=0, status='pending', due=now()
    WHERE id=123 AND status='failed';

Restrict database and sheet access. Set retention and deletion schedules for messages, orders, logs and backups before onboarding customers. No automated purge or staff dashboard is included.

## Tests

Run npm test for field validation, cancellation, SQL transactions, duplicate events, demo isolation and a deliberately failed Sheets job followed by a successful retry. The expected simulated failure prints a pending provider error. Tests use embedded PostgreSQL via PGlite and a stub sender. For browser checks start the default app, set CHROME_PATH to a Chromium executable in a second terminal and run node smoke.js. It refreshes the screenshots. Real accounts, hosted PostgreSQL and public deployment require separate acceptance testing.
