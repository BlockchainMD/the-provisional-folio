import { chrome } from "../scripts/pdf.mjs";
import { site } from "../scripts/config.mjs";
import { run } from "../scripts/desk.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const b = await chrome();
try {
  const page = await b.newPage();
  let errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const home = await page.goto(site.origin + "/");
  assert.equal(home.status(), 200);
  assert.match(
    home.headers()["content-security-policy"],
    /frame-ancestors 'none'/,
  );
  await page.evaluate(async () => await document.fonts.ready);
  const bytes = await page.evaluate(
    () =>
      performance
        .getEntriesByType("resource")
        .reduce((a, r) => a + r.transferSize, 0) +
      performance.getEntriesByType("navigation")[0].transferSize,
  );
  console.log("Cold home transfer", bytes);
  for (let slug of ["chopin-repeat", "beethoven-op130"]) {
    const path = "/research/" + slug + "/";
    await page.goto(site.origin + path);
    assert.equal(
      await page.getAttribute("link[rel=canonical]", "href"),
      site.origin + path,
    );
    const pdf = await page.getAttribute(
      "meta[name=citation_pdf_url]",
      "content",
    );
    assert.equal(pdf, site.origin + path + "v1/paper.pdf");
    await page
      .locator("audio")
      .first()
      .evaluate(async (a) => {
        a.muted = true;
        await a.play();
        a.pause();
      });
    assert.ok(
      await page
        .locator("audio")
        .first()
        .evaluate((a) => a.duration > 0),
    );
    const response = await page.request.get(pdf);
    assert.equal((await response.body()).subarray(0, 5).toString(), "%PDF-");
    console.log(slug, "audio and PDF verified");
  }
  for (const path of [
    "/admin/",
    "/.private/",
    "/editorial/desk.html",
    "/.git/config",
    "/site.json",
    "/unpublished/",
  ]) {
    let r = await page.request.get(site.origin + path);
    assert.equal(r.status(), 404, path);
  }
  await page.goto(site.origin + "/exchange/?article=chopin-repeat&kind=Error");
  assert.equal(await page.inputValue("select[name=article]"), "chopin-repeat");
  const message =
    "Private automation test. Delete after owner verification. " + randomUUID();
  await page.fill("textarea", message);
  await page.waitForTimeout(3200);
  if (Date.now() % 20000 > 17000) await page.waitForTimeout(3200);
  const wait = page.waitForResponse(
    (r) =>
      r.url().startsWith("https://firestore.googleapis.com/") &&
      r.request().method() === "POST",
    { timeout: 14000 },
  );
  await page.click("button[type=submit]");
  const res = await wait;
  assert.equal(res.status(), 200);
  const doc = await res.json();
  assert.equal(doc.fields.message.stringValue, message);
  assert.match(
    doc.name,
    /^projects\/the-provisional-record\/databases\/\(default\)\/documents\/letters\/\d+$/,
  );
  let link = "https://firestore.googleapis.com/v1/" + doc.name;
  const auth = {
    Authorization: "Bearer " + run("gcloud", ["auth", "print-access-token"]),
  };
  const own = await fetch(link, { headers: auth });
  assert.equal((await own.json()).fields.message.stringValue, message);
  const check = await fetch(link);
  assert.equal(check.status, 403);
  const removed = await fetch(
    link + "?currentDocument.updateTime=" + encodeURIComponent(doc.updateTime),
    { method: "DELETE", headers: auth },
  );
  assert.equal(removed.status, 200);
  assert.match(await page.textContent("#feedback"), /Received privately/);
  assert.deepEqual(errors, []);
  console.log(
    "PASS. Live Google-hosted form delivered to owner. Anonymous read denied. Test entry removed.",
  );
} finally {
  await b.close();
}
