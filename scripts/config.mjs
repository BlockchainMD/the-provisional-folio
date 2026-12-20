import fs from "node:fs";
export const read = (file) => fs.readFileSync(file, "utf8"),
  json = (file) => JSON.parse(read(file)),
  site = json("site.json");
export const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const prettyDate = (d) =>
    new Date(d + "T12:00Z").toLocaleDateString("en-GB", {
      dateStyle: "long",
      timeZone: "UTC",
    }),
  pathOf = (a) => "/research/" + a.slug + "/",
  ver = (a) => pathOf(a) + "v" + a.version + "/",
  indexKey = (s) =>
    s
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || Buffer.from(s).toString("hex");
