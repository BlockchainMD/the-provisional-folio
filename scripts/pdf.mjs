import { serve } from "./serve.mjs";
import { chromium } from "playwright";
import { ver, site } from "./config.mjs";
export const chrome = () =>
  chromium.launch({ channel: "chrome", headless: true });
export async function printAll(articles) {
  const browser = await chrome(),
    { s, url } = await serve("dist");
  try {
    const page = await browser.newPage();
    await page.route("**/*", (r) =>
      r
        .request()
        .url()
        .startsWith(url + "/")
        ? r.continue()
        : r.abort(),
    );
    for (let a of articles) {
      await page.goto(url + ver(a));
      await page.evaluate(async () => {
        document.querySelectorAll("details").forEach((d) => (d.open = true));
        document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
        await document.fonts.ready;
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      await page.emulateMedia({ media: "print" });
      const base = site.origin + ver(a);
      await page.evaluate((base) => {
        for (let link of document.links)
          if (link.origin === location.origin)
            link.href = link.href.replace(
              location.origin,
              new URL(base).origin,
            );
      }, base);
      await page.pdf({
        path: "dist" + ver(a) + "paper.pdf",
        format: "A4",
        printBackground: true,
        margin: { top: "20mm", bottom: "20mm", left: "21mm", right: "21mm" },
        displayHeaderFooter: true,
        headerTemplate:
          '<div style="width:100%;margin:0 21mm;font:10px Arial;letter-spacing:2px;color:#983a20">THE PROVISIONAL FOLIO</div>',
        footerTemplate:
          '<div style="width:100%;margin:0 21mm;display:flex;justify-content:space-between;font:9px Arial;color:#37554e"><span>' +
          base +
          '</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
      });
    }
  } finally {
    await browser.close();
    s.close();
  }
}
