import fs from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";
import {
  site,
  esc as e,
  indexKey,
  pathOf as path,
  ver,
  read,
  json,
} from "./config.mjs";
import { inventory } from "./content.mjs";
import {
  frame,
  entry,
  intro,
  pages,
  home,
  explore,
  frontier,
  exchange,
  editorial,
  article,
  citation,
} from "./views.mjs";
const { origin, name, tagline } = site;
const all = inventory(),
  list = all.map((h) => h.at(-1)),
  urls = [];
const dist = "dist";
if (fs.existsSync(dist)) fs.rmSync(dist, { recursive: true });
fs.cpSync("public", dist, { recursive: true });
const write = (u, txt) => {
  const target = join(dist, u);
  fs.mkdirSync(dirname(target), { recursive: true });
  fs.writeFileSync(target, txt);
};
const page = (u, t, c, opts = {}) => {
  write(u + "index.html", frame(u, t, c, opts));
  if (!opts.noindex) urls.push(origin + u);
};
const cp = (infile, out) => {
  fs.mkdirSync(dirname(dist + out), { recursive: true });
  fs.copyFileSync(infile, dist + out);
};
for (let [font, name, kind] of [
  ["source-serif-4", "serif", "standard"],
  ["dm-sans", "sans", "wght"],
  ["bodoni-moda", "display", "500"],
]) {
  const dir =
    "node_modules/@fontsource" +
    (name === "display" ? "" : "-variable") +
    "/" +
    font +
    "/";
  for (let style of name === "serif" ? ["normal", "italic"] : ["normal"])
    cp(
      dir + "files/" + font + "-latin-" + kind + "-" + style + ".woff2",
      "/fonts/" + name + "-" + style + ".woff2",
    );
  cp(dir + "LICENSE", "/fonts/" + font + "-LICENSE.txt");
}
cp("node_modules/abcjs/dist/abcjs-basic-min.js", "/abc.js");
cp("node_modules/abcjs/LICENSE.md", "/abc-license.txt");
cp("node_modules/katex/dist/katex.min.css", "/math/katex.min.css");
cp("node_modules/katex/LICENSE", "/math/LICENSE.txt");
fs.cpSync("node_modules/katex/dist/fonts", "dist/math/fonts", {
  recursive: true,
});
await sharp("public/chopin.webp")
  .resize(1200, 630)
  .jpeg({ quality: 82 })
  .toFile("dist/share.jpg");
page("/", "", home(list), {
  description:
    "Independent research with open methods, source materials, objections and a path to replication. Founded by Jonathan S. Rouwhorst.",
  ld: {
    "@type": "Periodical",
    name,
    url: origin,
    founder: { "@type": "Person", name: site.editor },
  },
});
page("/archive/", "Research archive", explore(list));
page("/frontier/", "Research Frontier", frontier(list));
page("/exchange/", "The Exchange", exchange(list));
for (let [k, [t, d]] of Object.entries(pages))
  page("/" + k + "/", t, editorial(k, list), { description: d });
for (let field of ["subjects", "authors"]) {
  const mapping = new Map(),
    title = field === "authors" ? "Contributors" : "Subjects";
  for (let a of list)
    for (let k of field === "subjects"
      ? [a.subject]
      : a.people.map((p) => p.name))
      mapping.set(k, [...(mapping.get(k) || []), a]);
  const root = "/" + field + "/";
  page(
    root,
    title,
    intro("Index", title) +
      `<div class="reading prose">${[...mapping].map(([k, items]) => `<p><a href="${root + indexKey(k)}/">${e(k)}</a> · ${items.length}</p>`).join("")}<a href="/archive/#query">Search the archive</a></div>`,
  );
  for (let [key, items] of mapping)
    page(
      root + indexKey(key) + "/",
      key,
      intro(title, key) + items.map(entry).join(""),
    );
}
const bib = (s) => s.replace(/[{}\\\n\r]/g, " ").replace(/[&%#_$]/g, "\\$&");
for (let hist of all)
  for (let a of hist) {
    const latest = hist.at(-1) === a,
      v = ver(a),
      slug = path(a);
    const canonical = origin + v;
    const ld = {
      "@type": "ScholarlyArticle",
      headline: a.title,
      description: a.dek,
      abstract: a.abstract,
      url: origin + slug,
      version: String(a.version),
      datePublished: hist[0].date,
      dateModified: a.date,
      contributor: a.people.map((p) => ({
        "@type": "Role",
        roleName: p.role,
        contributor: { "@type": "Person", name: p.name },
      })),
      publisher: { "@type": "Organization", name },
      citation: a.references.map((r) => r.url),
      isAccessibleForFree: true,
    };
    let extra = [
      ["title", a.title],
      ...a.people
        .filter((p) => /\bauthor\b/i.test(p.role))
        .map((p) => ["author", p.name]),
      ["publication_date", hist[0].date.replaceAll("-", "/")],
      ["journal_title", name],
      ["pdf_url", canonical + "paper.pdf"],
      ["abstract_html_url", origin + slug],
      ...(a.doi ? [["doi", a.doi]] : []),
    ]
      .map(([k, x]) => `<meta name="citation_${k}" content="${e(x)}">`)
      .join("");
    extra += a.people
      .map(
        (p) =>
          '<meta name="DC.contributor" content="' +
          e(p.name + " (" + p.role + ")") +
          '">',
      )
      .join("");
    const authors = a.people.filter((p) => /\bauthor\b/i.test(p.role));
    if (authors.length)
      ld.author = authors.map((p) => ({ "@type": "Person", name: p.name }));
    const content = article(a, hist, list);
    if (latest)
      page(slug, a.title, content, { a, description: a.claim, ld, extra });
    page(v, a.title + " · v" + a.version, content, {
      a,
      description: a.claim,
      noindex: true,
      ld: { ...ld, url: canonical },
    });
    for (let f of a.media) cp(a.dir + "/media/" + f, v + "media/" + f);
    const { dir, authority, ...pub } = a;
    write(
      v + "article.json",
      JSON.stringify(
        { ...pub, citation: citation(a), url: canonical },
        null,
        2,
      ),
    );
    write(v + "body.md", a.body);
    const credits = a.people
      .map((p) => p.name + " (" + p.role + ")")
      .join(", ");
    write(
      v + "cite.bib",
      `@misc{${a.slug}-v${a.version},
  title = {{${bib(a.title)}}},
${authors.length ? "  author = {" + authors.map((p) => bib(p.name)).join(" and ") + "},\n" : ""}  howpublished = {${name}},
  note = {${bib(credits)}, version ${a.version}},
  year = {${a.date.slice(0, 4)}},
  url = {${canonical}}${a.doi ? ",\n  doi = {" + bib(a.doi) + "}" : ""}
}
`,
    );
    write(
      v + "cite.ris",
      `TY  - GEN
TI  - ${a.title}
${authors.map((p) => "AU  - " + p.name + "\n").join("")}T2  - ${name}
N1  - ${credits}, version ${a.version}
PY  - ${a.date.replaceAll("-", "/")}
UR  - ${canonical}
${a.doi ? "DO  - " + a.doi + "\n" : ""}ER  -
`.replaceAll("\n", "\r\n"),
    );
  }
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
write(
  "/sitemap.xml",
  xml +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => "<url><loc>" + u + "</loc></url>").join("")}</urlset>`,
);
write(
  "/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
);
write(
  "/feed.xml",
  xml +
    `<rss version="2.0"><channel><title>${name}</title><link>${origin}/</link><description>${tagline}</description>${list.map((a) => `<item><title>${e(a.title)}</title><description>${e(a.claim)}</description><link>${origin + path(a)}</link><guid>${origin + ver(a)}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`,
);
write(
  "/atom.xml",
  xml +
    `<feed xmlns="http://www.w3.org/2005/Atom"><title>${name}</title><id>${origin}/</id><link href="${origin}/atom.xml" rel="self"/><updated>${list[0].date}T00:00:00Z</updated><author><name>${name}</name></author>${list.map((a) => `<entry><id>${origin + ver(a)}</id><title>${e(a.title)}</title><updated>${a.date}T00:00:00Z</updated><link href="${origin + path(a)}"/><summary>${e(a.claim)}</summary></entry>`).join("")}</feed>`,
);
write(
  "/404.html",
  frame(
    "/404.html",
    "Page missing",
    intro("404", "This page is missing.") +
      '<a class="forward" href="/archive/">Search the archive →</a>',
    { noindex: true },
  ),
);
console.log(
  "Generated",
  urls.length,
  "indexed pages and",
  all.flat().length,
  "edition pages",
);
if (!process.argv.includes("--html"))
  await (await import("./pdf.mjs")).printAll(all.flat());
