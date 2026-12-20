import { chrome } from "../scripts/pdf.mjs";
import { serve } from "../scripts/serve.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import { site } from "../scripts/config.mjs";
const b = await chrome(),
  { s, url } = await serve("dist");
try {
  const base = process.argv.includes("--live") ? site.origin : url;
  let errors = [];
  for (let width of [1380, 390, 768, 320]) {
    const p = await b.newPage({ viewport: { width, height: 960 } });
    p.on("pageerror", (err) => errors.push(err.message));
    for (let path of [
      "/",
      "/research/chopin-repeat/",
      "/research/beethoven-op130/",
      "/frontier/",
      "/exchange/",
      "/archive/",
      "/about/",
    ]) {
      let r = await p.goto(base + path);
      assert.equal(r.status(), 200);
      await p.evaluate(async () => await document.fonts.ready);
      if (width > 320 && width !== 768 && !process.argv.includes("--live"))
        await p.screenshot({
          path: "../" + width + path.replaceAll("/", "_") + ".jpg",
          quality: 83,
        });
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        errors.push(path + width + " overflow");
      if (path === "/") {
        await p.click("#theme");
        assert.equal(await p.getAttribute("html", "data-theme"), "dark");
        if (width === 390) {
          await p.click("#menu");
          assert(await p.isVisible("nav"));
        }
        await p.click("#theme");
      }
      if (path.includes("research/")) {
        const old = await p.textContent("output");
        await p.click(".switch button:last-child");
        assert.notEqual(await p.textContent("output"), old);
        if (path.includes("chopin"))
          assert((await p.locator(".katex").count()) > 0);
      }
      if (path === "/archive/") {
        await p.fill("#query", "chopin");
        assert.ok((await p.locator(".entry:visible").count()) >= 1);
      }
    }
    await p.close();
  }
  console.log("Layout and interaction checks", errors);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  s.close();
}
