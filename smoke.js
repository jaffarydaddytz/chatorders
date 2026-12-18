import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: [],
});
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.on("pageerror", console.error);
    await p.goto("http://localhost:3000");
    await p.waitForSelector(".hero", { timeout: 5000 });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "./previews/home" + width + ".png",
      fullPage: true,
    });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.locator(".hero a").first().click();
    for (const msg of [
      "Hello",
      "Amina Ali",
      "+255700000001",
      "Cement",
      "50 bags",
      "Mbezi, Dar es Salaam",
      "Edit",
      "4",
      "60 bags",
      "Confirm",
    ]) {
      await p.locator("input").fill(msg);
      await p.locator("input").press("Enter");
      await p.waitForFunction(
        (n) => document.querySelectorAll(".bubble").length >= n,
        3 +
          2 *
            [
              "Hello",
              "Amina Ali",
              "+255700000001",
              "Cement",
              "50 bags",
              "Mbezi, Dar es Salaam",
              "Edit",
              "4",
              "60 bags",
              "Confirm",
            ].indexOf(msg),
        { timeout: 3000 },
      );
    }
    await p.screenshot({
      path: "./previews/demo" + width + ".png",
      fullPage: true,
    });
    await p.reload();
    await p.waitForSelector(".latest", { state: "attached" });
    assert.match(await p.locator(".latest").innerText(), /60 bags/);
    assert.match(await p.locator(".email article").textContent(), /60 bags/);
    assert.equal(await p.locator(".log article").count(), 4);
    if (width < 500)
      for (const i of [1, 2, 3]) {
        await p.locator(".tabs button").nth(i).click();
        assert(await p.locator(".panel").nth(i).isVisible());
        assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      }
    await p.getByText("Reset demo").click();
    assert.equal(await p.locator(".latest").count(), 0);
    console.log("Passed", width);
  }
} finally {
  await browser.close();
}
