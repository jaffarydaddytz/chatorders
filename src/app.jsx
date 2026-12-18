import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import {
  ArrowUpRight,
  ArrowRight,
  Store,
  MessageCircle,
  MessagesSquare,
  ClipboardList,
  CircleCheck,
  FileSpreadsheet,
  Bell,
  Mail,
  Layers,
  Clock,
  RotateCcw,
  Send,
  Settings,
  CheckCheck,
  Info,
  Check,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "@fontsource/rancho/latin.css";
import "./style.css";
import { advance, confirmation, fields } from "../engine.js";

const button = cva(
  "inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-emerald-700 text-white hover:bg-emerald-800",
        outline:
          "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);
function Button({ asChild, variant, ...props }) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={button({ variant })} {...props} />;
}
const demo = location.pathname.startsWith("/demo");
function Header({ reset, busy }) {
  return (
    <header>
      <nav>
        <a href="/" className="brand">
          ChatOrders
        </a>
        {demo ? (
          <>
            <small>Demo mode</small>
            <Button variant="outline" disabled={busy} onClick={reset}>
              <RotateCcw />
              Reset demo
            </Button>
          </>
        ) : (
          <>
            <a className="navlink" href="#how">
              How it works
            </a>
            <a className="navlink" href="#features">
              Features
            </a>
            <Button asChild>
              <a href="/demo">
                Try live demo <ArrowUpRight />
              </a>
            </Button>
          </>
        )}
      </nav>
    </header>
  );
}
const steps = [
  [MessageCircle, "Message on WhatsApp"],
  [ClipboardList, "Share order details"],
  [CircleCheck, "Review and confirm"],
  [FileSpreadsheet, "Save to Google Sheets"],
  [Bell, "Notify both sides"],
];
const features = [
  [
    MessagesSquare,
    "Guided conversations",
    "Ask for one order detail at a time.",
  ],
  [
    FileSpreadsheet,
    "Google Sheets sync",
    "Record each confirmed order in a shared sheet.",
  ],
  [
    CircleCheck,
    "Order confirmations",
    "Give customers a reference number in WhatsApp.",
  ],
  [Mail, "Sales email alerts", "Send the full order to your sales team."],
  [Layers, "Duplicate prevention", "Ignore repeated webhook deliveries."],
  [Clock, "24/7 order collection", "Accept orders even after closing time."],
];
function Shop() {
  return (
    <div className="shop">
      <Store />
      <div>
        ABC Supplies<span>● Online</span>
      </div>
    </div>
  );
}
function Bubble({ m }) {
  return (
    <div className={m.mine ? "bubble mine" : "bubble"}>
      {m.text}
      <time>
        {m.time}
        {m.mine && <CheckCheck />}
      </time>
    </div>
  );
}
function Landing() {
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div>
            <b className="eyebrow">● &nbsp; WHATSAPP ORDER AUTOMATION</b>
            <h1>
              Turn WhatsApp conversations into <em>confirmed orders.</em>
            </h1>
            <p>
              Collect orders, save them to Google Sheets and notify your sales
              team automatically, 24/7.
            </p>
            <div className="flex gap-3">
              <Button asChild>
                <a href="/demo">
                  Try live demo <ArrowRight />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href="#how">How it works</a>
              </Button>
            </div>
          </div>
          <div className="art">
            <div className="sample">
              <Shop />
              <div className="chat">
                {[
                  "Hi, I’d like to order 50 bags of cement.",
                  "Where should we deliver?",
                  "Mbezi, Dar es Salaam",
                  "Please confirm: 50 bags of cement to Mbezi.",
                  "Confirm order ✓",
                  "Order #CO-1042 received!",
                ].map((text, i) => (
                  <Bubble
                    key={i}
                    m={{
                      text,
                      mine: i % 2 === 0,
                      time: "10:2" + (4 + Math.floor(i / 2)),
                    }}
                  />
                ))}
              </div>
            </div>
            <strong>
              <FileSpreadsheet /> Saved to Google Sheets <CircleCheck />
            </strong>
          </div>
        </section>
        <section id="how">
          <h2>How it works</h2>
          <div className="steps">
            {steps.map(([Icon, t]) => (
              <div key={t}>
                <Icon />
                <b>{t}</b>
              </div>
            ))}
          </div>
        </section>
        <section id="features">
          <h2>Built for your sales team</h2>
          <div className="features">
            {features.map(([Icon, t, p]) => (
              <article key={t}>
                <Icon />
                <div>
                  <b>{t}</b>
                  <p>{p}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="cta">
          <h2>Experience automated ordering yourself.</h2>
          <Button asChild variant="outline">
            <a href="/demo">
              Launch interactive demo <ArrowRight />
            </a>
          </Button>
        </section>
        <footer>
          <span className="brand">ChatOrders</span> © 2026 ChatOrders. Developed
          by Plotbase Technologies.
        </footer>
      </main>
    </>
  );
}
const time = () =>
  new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
const blank = () => ({
  session: crypto.randomUUID(),
  state: {},
  messages: [
    {
      text: "Send Hello to place a sample order. Use fictional details only.",
      time: time(),
    },
  ],
  orders: [],
});
const seed = [
  [
    "Example A",
    "Joseph Msuya",
    "+255 7XX XXX 118",
    "Bricks",
    "1000 pcs",
    "Tegeta",
  ],
  [
    "Example B",
    "Neema Hassan",
    "+255 7XX XXX 204",
    "Sand",
    "5 trucks",
    "Bunju",
  ],
];
const tabs = [
  ["Chat", MessageCircle],
  ["Sheet", FileSpreadsheet],
  ["Email", Mail],
  ["Log", Settings],
];
function Title({ i, title, sub }) {
  const Icon = tabs[i][1];
  return (
    <div className="title">
      <Icon />
      <div>
        <h3>{title}</h3>
        <p>{sub}</p>
      </div>
    </div>
  );
}
function Demo() {
  const [data, set] = useState(
    () => JSON.parse(sessionStorage.getItem("chatorders") || "null") || blank(),
  );
  const [tab, select] = useState(0),
    [input, type] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(false);
  const bottom = useRef(),
    pending = useRef(),
    box = useRef();
  useEffect(() => {
    sessionStorage.setItem("chatorders", JSON.stringify(data));
    bottom.current.scrollTop = bottom.current.scrollHeight;
  }, [data, tab]);
  const { messages, state, orders } = data,
    last = orders.at(-1),
    id = last && "#CO-" + last.id;
  async function submit(value) {
    if (busy || !value.trim()) return;
    wait(true);
    warn(false);
    try {
      const req = (pending.current ??= {
        session: data.session,
        event: crypto.randomUUID(),
        input: value,
      });
      const config = await fetch("/api/config").then((r) => r.json());
      let result;
      if (config.dbDemo) {
        const response = await fetch("/api/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(req),
        });
        if (!response.ok) throw Error();
        result = await response.json();
      } else {
        result = advance(state, req.input);
        if (result.order) {
          result.id = 1042 + orders.length;
          result.text = confirmation(result.id);
        }
      }
      const now = time();
      set({
        ...data,
        state: result.state,
        messages: [
          ...messages,
          { mine: true, text: req.input, time: now },
          { text: result.text, time: now },
        ],
        orders: result.order ? [...orders, { ...result, time: now }] : orders,
      });
      pending.current = null;
      type("");
    } catch {
      warn(true);
    } finally {
      wait(false);
      setTimeout(() => box.current.focus(), 5);
    }
  }
  const choices =
    state.step === 5
      ? ["Confirm order", "Edit", "Cancel"]
      : state.step === 6
        ? ["1", "2", "3", "4", "5"]
        : state.step == null
          ? ["Hello"]
          : ["Cancel"];
  return (
    <>
      <Header
        busy={busy}
        reset={() => {
          pending.current = null;
          warn(false);
          type("");
          set(blank());
          select(0);
        }}
      />
      <main className="demo">
        <h1>Order simulator</h1>
        <p>Try a WhatsApp order and see what your sales team receives.</p>
        <div className="tabs">
          {tabs.map(([label, Icon], i) => (
            <button
              key={label}
              aria-pressed={tab === i}
              onClick={() => select(i)}
            >
              <Icon />
              {label}
              {last && i > 0 ? " •" : ""}
            </button>
          ))}
        </div>
        <div className="panels" data-tab={tab}>
          <section className="panel simulator">
            <Shop />
            <div className="chat" ref={bottom} aria-live="polite">
              {messages.map((m, i) => (
                <Bubble key={i} m={m} />
              ))}
              <div className="choices">
                {error ? (
                  <button onClick={() => submit("retry")}>
                    Connection issue · Retry
                  </button>
                ) : (
                  choices.map((c) => (
                    <button key={c} disabled={busy} onClick={() => submit(c)}>
                      {c}
                    </button>
                  ))
                )}
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(input);
              }}
            >
              <input
                aria-label="Message"
                maxLength={300}
                ref={box}
                value={input}
                disabled={busy || error}
                onChange={(e) => type(e.target.value)}
                placeholder="Type a message…"
              />
              <button aria-label="Send" disabled={busy || error}>
                <Send />
              </button>
            </form>
          </section>
          <section className="panel sheet">
            <Title
              i={1}
              title="Google Sheets preview"
              sub="Confirmed orders appear here. The latest row is highlighted."
            />
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {["", "A", "B", "C", "D", "E", "F"].map((v) => (
                      <th key={v}>{v}</th>
                    ))}
                  </tr>
                  <tr>
                    {[
                      "1",
                      "Order ID",
                      "Customer",
                      "Phone",
                      "Product",
                      "Qty",
                      "Address",
                    ].map((v) => (
                      <th key={v}>{v}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...orders
                      .slice()
                      .reverse()
                      .map((o) => ["#CO-" + o.id, ...o.order]),
                    ...seed,
                  ].map((row, i) => (
                    <tr
                      key={row[0]}
                      className={i === 0 && last ? "latest" : ""}
                    >
                      {[i + 2, ...row].map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {last && (
              <div className="mobileDetails">
                <b>Latest order · {id}</b>
                <Details order={last.order} />
              </div>
            )}
          </section>
          <section className="panel email">
            <Title
              i={2}
              title="Sales email preview"
              sub="Notification for your sales team"
            />
            {last ? (
              <article>
                <div>
                  To &nbsp; sales@example.com
                  <br />
                  Subject &nbsp; <b>New order {id}</b>
                </div>
                <p>Hello Sales Team,</p>
                <Details order={last.order} />
                <p>Please contact the customer to arrange delivery.</p>
                <span className="brand">ChatOrders</span>
              </article>
            ) : (
              <p className="empty">
                Confirm an order to preview the sales email.
              </p>
            )}
          </section>
          <section className="panel log">
            <Title
              i={3}
              title="Automation log"
              sub="Simulated steps for the latest order"
            />
            {last ? (
              [
                "Order saved",
                "Sheet row added",
                "Confirmation sent",
                "Sales email prepared",
              ].map((s, i) => (
                <article key={s}>
                  <Check />
                  <div>
                    <time>{last.time}</time>
                    <b>{s}</b>
                    <p>
                      {
                        [
                          id + " received from WhatsApp.",
                          "Order added to Google Sheets.",
                          "Receipt for " + last.order[0] + ".",
                          "Ready for sales@example.com.",
                        ][i]
                      }
                    </p>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty">Waiting for your first confirmed order.</p>
            )}
          </section>
        </div>
        <aside>
          <Info /> Simulation only. No messages or emails are sent.
        </aside>
      </main>
    </>
  );
}
function Details({ order }) {
  return (
    <dl>
      {order.map((v, i) => (
        <React.Fragment key={i}>
          <dt>{fields[i]}</dt>
          <dd>{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
createRoot(document.getElementById("root")).render(
  demo ? <Demo /> : <Landing />,
);
