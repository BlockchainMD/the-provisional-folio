import assert from "node:assert/strict";
import { start } from "../scripts/admin.mjs";
import { chrome } from "../scripts/pdf.mjs";
import fs from "node:fs";
const { s, url } = await start();
let browser;
try {
  let endpoint = new URL(url).origin;
  let a = await fetch(endpoint + "/api", { method: "POST", body: "{}" });
  assert.equal(a.status, 403);
  let spoof = await fetch(endpoint + "/api", {
    method: "POST",
    headers: {
      Origin: "https://example.invalid",
      Authorization: "Bearer " + new URL(url).hash.slice(1),
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  assert.equal(spoof.status, 403);
  browser = await chrome();
  const p = await browser.newPage();
  await p.goto(url);
  await p.waitForSelector("#desk", { timeout: 12000 });
  assert.equal(new URL(p.url()).hash, "");
  await p.click("#inbox");
  await p.waitForFunction(() =>
    document.getElementById("status").innerText.includes("private letters"),
  );
  await p.locator("#letters button").first().click();
  const test = "desk-check-" + Date.now();
  try {
    p.once("dialog", (d) => d.accept(test));
    await p.click("#new");
    await p.waitForSelector("#fields input[data-field=title]");
    await p.fill("#fields input[data-field=title]", "Temporary desk check");
    await p.selectOption("#fields select[data-field=subject]", "Musicology");
    await p.fill(
      "#manuscript",
      '## Check\n\n```abc\nX:1\nT:Preview only\nM:4/4\nK:C\nCDEF GABc|\n```\n\n```chart\n{"caption":"Preview","rows":[["A",2]]}\n```',
    );
    await p.waitForSelector("#preview .abc svg");
    await p.waitForSelector("#preview meter");
    await p.fill("#manuscript", "## Private UI test\n\nLocal preview of $x^2$");
    await p.waitForSelector("#preview .katex");
    await p.click("#save");
    await p.waitForFunction(() =>
      document.getElementById("status").innerText.includes("Saved privately"),
    );
    assert.equal(
      fs.readFileSync(".private/drafts/" + test + "/body.md", "utf8"),
      "## Private UI test\n\nLocal preview of $x^2$",
    );
    const a = JSON.parse(
      fs.readFileSync(".private/drafts/" + test + "/article.json"),
    );
    assert.equal(a.title, "Temporary desk check");
    assert.equal(a.subject, "Musicology");
    await p.setInputFiles("#upload", {
      name: "demo.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("a,b\n1,2"),
    });
    await p.waitForSelector("#media button");
    await p.click("#validate");
    await p.waitForFunction(() =>
      document.getElementById("status").innerText.includes("must"),
    );
    console.log(
      "PASS. Google owner session, cross-origin denial, private letters, draft edits, math preview, media upload and validation.",
    );
  } finally {
    fs.rmSync(".private/drafts/" + test, { recursive: true, force: true });
  }
} finally {
  await browser?.close();
  s.close();
}
