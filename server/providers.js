import { GoogleAuth } from "google-auth-library";
import nodemailer from "nodemailer";
import { summary } from "../engine.js";
const e = process.env;
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function providers() {
  const auth = new GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const mail = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: +e.SMTP_PORT,
    secure: e.SMTP_PORT === "465",
    requireTLS: true,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASS },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });
  return async ({ kind, payload, sender }) => {
    const { id, data, date, text } = payload;
    if (kind === "whatsapp") {
      const response = await fetch(
        "https://graph.facebook.com/" +
          e.GRAPH_VERSION +
          "/" +
          e.PHONE_NUMBER_ID +
          "/messages",
        {
          method: "POST",
          signal: AbortSignal.timeout(20000),
          headers: {
            Authorization: "Bearer " + e.WHATSAPP_TOKEN,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: sender,
            type: "text",
            text: { body: text },
          }),
        },
      );
      if (!response.ok)
        throw Object.assign(Error(), { status: response.status });
    } else if (kind === "sheet") {
      // Stable row assignment makes retrying a write safe on the reserved tab.
      const row = id + 1;
      await auth.request({
        method: "PUT",
        url:
          "https://sheets.googleapis.com/v4/spreadsheets/" +
          e.SHEET_ID +
          "/values/Orders!A" +
          row +
          ":G" +
          row +
          "?valueInputOption=RAW",
        data: { values: [["CO-" + id, ...data, date]] },
        timeout: 20000,
      });
    } else if (kind === "email") {
      const subject = "New order #CO-" + id,
        body = summary(data) + "\nReceived: " + date;
      await mail.sendMail({
        from: e.MAIL_FROM,
        to: e.SALES_EMAIL,
        subject,
        text: body,
        html:
          '<h2 style="color:#006746">' +
          subject +
          "</h2><p>" +
          escape(body).replaceAll("\n", "<br>") +
          "</p><p>Please contact the customer to arrange delivery.</p>",
      });
    } else throw Error("Unknown job");
  };
}
