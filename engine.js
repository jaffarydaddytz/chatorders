export const fields = [
  "Full name",
  "Phone",
  "Product",
  "Quantity",
  "Delivery address",
];
const prompts = [
  "What is your full name?",
  "What is your phone number, including country code?",
  "What product would you like to order?",
  "How many do you need? Include a unit if helpful, e.g. 50 bags.",
  "Where should we deliver? Include the area and city.",
];
const valid = [
  (s) => /^[\p{L}][\p{L}\p{M} .’'-]{1,89}$/u.test(s) && /\s\p{L}/u.test(s),
  (s) => /^\+?[1-9]\d{7,14}$/.test(s.replace(/[ ()-]/g, "")),
  (s) => s.length <= 100 && /[\p{L}\d]/u.test(s),
  (s) => /^[1-9]\d{0,6}(?:\s+[\p{L} ]{1,20})?$/u.test(s),
  (s) => s.length >= 5 && s.length <= 240 && /\p{L}/u.test(s),
];
export function summary(data) {
  return fields.map((name, i) => name + ": " + data[i]).join("\n");
}
export function advance(previous, input, business = "ABC Supplies") {
  const s = input.trim().replace(/\s+/g, " "),
    cmd = s.toLowerCase();
  let { step = -1, data = [], editing = false } = previous || {};
  data = [...data];
  function reply(text) {
    return { state: { step, data, editing }, text };
  }
  if (cmd === "cancel")
    return { state: {}, text: "Order cancelled. Send Hello to start again." };
  if (step === -1 || cmd === "restart") {
    step = 0;
    data = [];
    editing = false;
    return reply(
      "Welcome to " +
        business +
        "! " +
        prompts[0] +
        "\nType Cancel anytime to stop.",
    );
  }
  function review() {
    step = 5;
    editing = false;
    return reply(
      "Please review your order\n\n" +
        summary(data) +
        "\n\nReply Confirm, Edit or Cancel.",
    );
  }
  if (step === 5) {
    if (["confirm", "confirm order", "1"].includes(cmd))
      return { state: {}, order: data };
    if (cmd === "edit" || cmd === "2") {
      step = 6;
      return reply(
        "Which field? Reply with a number.\n" +
          fields.map((f, i) => i + 1 + ". " + f).join("\n"),
      );
    }
    return review();
  }
  if (step === 6) {
    if (!/^[1-5]$/.test(s)) return reply("Choose a number from 1 to 5.");
    step = Number(s) - 1;
    editing = true;
    return reply(prompts[step]);
  }
  if (!valid[step](s))
    return reply(
      [
        "Enter your first and last name.",
        "Use 8–15 digits including country code, e.g. +255700000001.",
        "Enter a product name up to 100 characters.",
        "Enter a positive whole number, e.g. 50 bags.",
        "Enter an address with 5–240 characters.",
      ][step],
    );
  data[step] = step === 1 ? s.replace(/[ ()-]/g, "") : s;
  step++;
  return editing || step === 5 ? review() : reply(prompts[step]);
}
export const confirmation = (id) =>
  "Order #CO-" + id + " received! Our sales team will contact you shortly.";
