import {
  site,
  esc as e,
  prettyDate as date,
  indexKey,
  pathOf as path,
  ver,
  read,
  json,
} from "./config.mjs";
import { render } from "./content.mjs";
export const pages = json("editorial/pages.json");
const { origin, name, tagline } = site;
const menu = {
  "/": "Latest",
  "/archive/": "Archive",
  "/frontier/": "Research Frontier",
  "/exchange/": "The Exchange",
  "/about/": "About",
};
const links = (obj, here = "") =>
  Object.entries(obj)
    .map(
      ([url, label]) =>
        `<a href="${url}"${here === url ? ' aria-current="page"' : ""}>${e(label)}</a>`,
    )
    .join("");
const icon = (paths) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">${paths}</svg>`;
const logo = '<img src="/mark.svg" width="48" height="48" alt="">';
const urlOf = (p) => "/authors/" + indexKey(p.name) + "/";
const subject = (a) => "/subjects/" + indexKey(a.subject) + "/";
export const people = (a) =>
  a.people.map((p) => `<a href="${urlOf(p)}">${e(p.name)}</a>`).join(", ");
const img = (a, lazy = false) =>
  a.cover
    ? `<img class="art" src="${a.cover.startsWith("/") ? a.cover : ver(a) + a.cover}" alt="${e(a.alt)}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'}>`
    : `<div class="placeholder">${logo}</div>`;
const notice = (a) =>
  a.status
    .filter((s) => ["Disputed", "Corrected", "Retracted"].includes(s))
    .map((s) => `<strong class="warn">${s} · ${e(a.evidence[s])}</strong>`)
    .join("");
const label = (a) =>
  `<div class="eyebrow"><a href="${subject(a)}">${e(a.subject)}</a><b>·</b>${e(a.type)}</div>${notice(a)}`;
const author = (a) =>
  `<div class="credit">${people(a)} <span>·</span> ${e(a.people[0].role)}</div>`;
export function frame(
  url,
  title,
  content,
  {
    a = null,
    description = tagline,
    extra = "",
    ld = null,
    noindex = false,
  } = {},
) {
  const imgPath = a?.cover
    ? a.cover.startsWith("/")
      ? a.cover
      : ver(a) + a.cover
    : "/share.jpg";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${e(title ? title + " | " + name : name + " — " + tagline)}</title>
 <meta name="description" content="${e(description)}"><link rel="canonical" href="${origin + url}">
 <meta property="og:title" content="${e(title || name)}"><meta property="og:url" content="${origin + url}"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="${a ? "article" : "website"}"><meta property="og:site_name" content="${name}"><meta property="og:image" content="${origin + imgPath}"><meta name="twitter:card" content="summary_large_image">
 <link rel="icon" href="/mark.svg"><link rel="alternate" type="application/rss+xml" title="RSS" href="/feed.xml"><link rel="alternate" type="application/atom+xml" title="Atom" href="/atom.xml">
 ${noindex ? '<meta name="robots" content="noindex">' : ""}${extra}
 <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...(ld || { "@type": "WebPage", name: title || name, url: origin + url, description }) }).replaceAll("<", "\\u003c")}</script>
 <script src="/theme.js"></script><link rel="stylesheet" href="/style.css">${a ? '<link rel="stylesheet" href="/math/katex.min.css">' : ""}${content.includes('class="abc"') ? '<script src="/abc.js" defer></script><script src="/blocks.js" defer></script>' : ""}<script defer src="/app.js"></script></head>
 <body><a class="skip" href="#main">Skip to content</a><header class="wrap">
 <div class="head"><div class="est">${logo}<span>EST. 2026</span></div><a class="mast" href="/"><span>The</span> Provisional Folio</a><div class="tools">
 <a href="/archive/#query" aria-label="Search research">${icon('<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>')}</a>
 <button id="theme" aria-label="Toggle light or dark mode" title="Reading theme">${icon('<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>')}</button>
 <button id="menu" aria-label="Menu" aria-controls="nav" aria-expanded="false">${icon('<path d="M2 5h20M2 12h20M2 19h20"/>')}</button></div></div>
 <div class="tag">${tagline}</div><nav id="nav" aria-label="Primary">${links(menu, url)}</nav></header>
 <main id="main" class="wrap">${content}</main>
 <footer><div class="wrap foot"><div>${logo}<a class="word" href="/">${name}</a><em>${tagline}</em><p>Founded and edited by<br><a href="/editor/">Jonathan S. Rouwhorst</a></p></div>
 <div><b>Research</b>${links({ "/archive/": "Archive", "/subjects/": "Subjects", "/authors/": "Contributors", "/frontier/": "Research Frontier", "/exchange/": "The Exchange", "/feed.xml": "RSS", "/atom.xml": "Atom" })}</div>
 <div><b>Publication</b>${links({ "/about/": "About", "/editor/": "Founder and editor", "/standards/": "Editorial standards", "/methodology/": "Methodology", "/ai/": "AI transparency", "/corrections/": "Corrections and retractions" })}</div>
 <div><b>Participate</b>${links({ "/submissions/": "Submission guidelines", "/collaboration/": "Collaboration", "/contact/": "Contact", "/privacy/": "Privacy", "/licensing/": "Licensing", [site.repo]: "Source on GitHub" })}</div>
 </div></footer></body></html>`;
}
export function entry(a) {
  return `<section class="entry" data-subject="${e(a.subject)}" data-entry="${e([a.title, a.dek, a.subject, a.type, a.abstract, ...a.status, ...a.concepts, ...a.people.map((p) => p.name), ...a.questions].join(" ").toLowerCase())}">
 <a href="${path(a)}" tabindex="-1" aria-hidden="true">${img(a, true)}</a><div>${label(a)}<h2><a href="${path(a)}">${e(a.title)}</a></h2><p>${e(a.dek)}</p><small>${people(a)} · ${date(a.date)}</small></div></section>`;
}
export const intro = (k, t, d = "") =>
  `<div class="intro"><div class="eyebrow">${e(k)}</div><h1>${e(t)}</h1>${d ? `<p class="deck">${e(d)}</p>` : ""}</div>`;
export function home(list) {
  let [a, ...rest] = list;
  return `<section class="lead"><div>${label(a)}<h1><a href="${path(a)}">${e(a.title)}</a></h1><p class="deck">${e(a.dek)}</p>${author(a)}
 <p class="date">${date(a.date)} &nbsp; / &nbsp; Version ${a.version}</p>
 <a class="forward" href="${path(a)}">Read the study <span>⟶</span></a></div><a href="${path(a)}" aria-label="Read ${e(a.title)}">${img(a)}</a></section>
 <div class="lower"><section><div class="rubric"><h2>More research</h2><a href="/archive/">View archive ↗</a></div>${rest.slice(0, 4).map(entry).join("")}</section>
 <aside><div class="rubric"><h2><a href="/frontier/">Research Frontier</a></h2></div><div class="eyebrow">Open question</div><a class="question" href="/frontier/">${e(list.flatMap((x) => x.questions)[0] || "Explore the connections between studies.")}</a><a class="forward" href="/frontier/">Explore questions ⟶</a></aside></div>
 <div class="manifest"><img src="/mark.svg" width="54" height="54" alt=""><p>An independent publication for findings that others can test, challenge and extend.</p><a href="/standards/">Our editorial standards ↗</a></div>`;
}
export function explore(list) {
  const options = [...new Set(list.map((a) => a.subject))]
    .map((s) => `<option>${e(s)}</option>`)
    .join("");
  return (
    intro("Index", "Research archive") +
    `<div class="search"><input id="query" type="search" aria-label="Search the archive" placeholder="Search titles, people, topics or questions"><select id="subject" aria-label="Subject"><option value="">All subjects</option>${options}</select></div><p id="count" aria-live="polite"></p><div class="results">${list.map(entry).join("")}</div>`
  );
}
export function frontier(list) {
  const concepts = [...new Set(list.flatMap((a) => a.concepts))];
  return (
    intro(
      "Open questions",
      "Research Frontier",
      "What would settle a doubt, or connect one discovery to another? Each question begins with a published result.",
    ) +
    `<div class="front">${list
      .flatMap((a) => a.questions.map((q) => [a, q]))
      .map(
        ([a, q], i) =>
          `<section><div class="eyebrow">Question ${String(i + 1).padStart(2, "0")}</div><h2>${e(q)}</h2><a href="${path(a)}">${e(a.title)}</a><a class="forward" href="/exchange/?article=${a.slug}&amp;kind=Research%20direction">Propose a test ⟶</a></section>`,
      )
      .join("")}</div>
 <section id="graph"><h2>Connections across studies</h2><p>Select a concept to find the studies that share it. Lines show editorial links, without implying cause.</p>
 <div class="network"><div>${concepts.map((c) => `<button aria-pressed="false">${e(c)}</button>`).join("")}</div><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${concepts.map((c, i) => list.map((a, j) => (a.concepts.includes(c) ? `<path vector-effect="non-scaling-stroke" d="M0 ${((i + 0.5) * 100) / concepts.length} C50 ${((i + 0.5) * 100) / concepts.length},50 ${((j + 0.5) * 100) / list.length},100 ${((j + 0.5) * 100) / list.length}" stroke="currentColor" fill="none"/>` : "")).join("")).join("")}</svg>
 <div>${list.map((a) => `<a href="${path(a)}"><span data-concepts="${e(JSON.stringify(a.concepts))}">${e(a.title)}</span></a>`).join("")}</div></div></section>`
  );
}
export function exchange(list) {
  return `<div class="reading">${intro("Correspondence", "The Exchange", "Point to an error, suggest another explanation or bring a result of your own. Letters go privately to the editor.")}
 <form id="letter"><label>Reason for writing<select name="kind">${["Criticism", "Error", "Alternative explanation", "Replication", "Evidence", "Research direction", "Related discovery", "Open question", "Response", "Collaboration", "Submission", "Contact", "Private disclosure"].map((k) => `<option>${k}</option>`).join("")}</select></label>
 <label>Regarding<select name="article"><option value="">The publication</option>${list.map((a) => `<option value="${a.slug}">${e(a.title)} · v${a.version}</option>`).join("")}</select></label>
 <label>Letter <small>30–4,000 characters</small><textarea name="message" rows="7" minlength="30" maxlength="4000" required placeholder="Identify the passage, your evidence and what would change the conclusion. Include a public source link if useful."></textarea></label>
 <label>Preferred credit, optional<input name="credit" maxlength="90"></label><label>Reply email, optional<input type="email" name="reply" maxlength="160"></label>
 <label hidden>Company<input name="company" tabindex="-1" autocomplete="off"></label>
 <label class="check"><input type="checkbox" name="consent"> I welcome a request to publish an attributed response.</label>
 <p>Omit sensitive personal details and confidential material. We seek separate agreement before publication. Read our <a href="/privacy/">privacy policy</a> and <a href="/submissions/">submission guidelines</a>.</p>
 <button type="submit" class="solid">Send to the editor →</button><p role="status" id="feedback"></p></form></div>`;
}
export function editorial(k, list) {
  const [title, deck, parts] = pages[k];
  return `<div class="reading">${intro("The publication", title, deck)}<div class="prose">${parts.map(([h, p]) => `<h2>${e(h)}</h2><p>${e(p)}</p>`).join("")}
 ${
   k === "corrections"
     ? list
         .filter((a) =>
           a.status.some((s) =>
             ["Corrected", "Disputed", "Retracted"].includes(s),
           ),
         )
         .map(entry)
         .join("")
     : ""
 }
 ${k === "editor" ? `<p><a href="${urlOf({ name: site.editor })}">Research index for Jonathan S. Rouwhorst</a></p>` : ""}
 <p><a class="forward" href="/exchange/?kind=${{ contact: "Contact", collaboration: "Collaboration", submissions: "Submission", corrections: "Error" }[k] || "Contact"}">Write to the editor ⟶</a></p></div></div>`;
}
export function citation(a) {
  return `${a.title} (${a.date}). ${a.people.map((p) => p.name + " (" + p.role + ")").join(", ")}. ${name}, v${a.version}. ${origin + ver(a)}`;
}
export function article(a, hist, list) {
  const v = ver(a),
    latest = hist.at(-1),
    related = list.filter(
      (b) =>
        b.slug !== a.slug &&
        (a.related?.includes(b.slug) ||
          b.concepts.some((c) => a.concepts.includes(c))),
    );
  return `<article>
 ${latest !== a ? `<div class="warn">Archived version · <a href="${path(a)}">Read the current version</a>${notice(latest)}</div>` : ""}
 <div class="storyhead">${label(a)}<h1>${e(a.title)}</h1><p class="deck">${e(a.dek)}</p>${author(a)}
 <p class="date">${date(a.date)} &nbsp; / &nbsp; Version ${a.version} &nbsp; / &nbsp; <a href="${v}paper.pdf">Download PDF ↓</a></p></div>
 ${a.cover ? `<div class="cover">${img(a)}</div>` : ""}
 <div class="paper"><aside><div class="rail"><b>On the record</b>${a.status.map((s) => `<a href="/standards/">${e(s)}</a>`).join("")}<hr>
 <a href="#abstract">Abstract</a><a href="#review">Review &amp; objections</a><a href="#sources">Data &amp; references</a><a href="#cite">Cite &amp; revisions</a><a href="/exchange/?article=${a.slug}">Respond ↗</a></div></aside>
 <div class="prose"><div class="finding"><div class="eyebrow">The finding</div>${e(a.claim)}</div>
 <section id="abstract"><h2>Abstract</h2><p>${e(a.abstract)}</p></section>
 ${render(a.body, v)}
 <section id="review"><h2>Review &amp; objections</h2><p>${e(a.review.mode)} · ${e(a.status.join(" · "))}</p>
 ${Object.entries(a.evidence || {})
   .map(([k, s]) => `<p><b>${e(k)}</b> · ${e(s)}</p>`)
   .join("")}
 <h3>Unresolved objections</h3>${a.review.unresolved.map((s) => `<p>${e(s)}</p>`).join("") || "<p>None recorded for this version.</p>"}
 <details><summary>Read the internal review</summary><dl>${Object.entries(
   a.review.findings,
 )
   .map(([role, s]) => `<dt>${e(role)}</dt><dd>${e(s)}</dd>`)
   .join("")}</dl></details></section>
 <section><h2>Open questions</h2><ul>${a.questions.map((s) => `<li>${e(s)}</li>`).join("")}</ul><a class="forward" href="/exchange/?article=${a.slug}">Contribute evidence or a response ⟶</a></section>
 <section class="notes" id="sources"><h2>Sources &amp; materials</h2><ol>${a.references.map((r) => `<li><a href="${e(r.url)}">${e(r.title)} ↗</a></li>`).join("")}</ol>
 <details><summary>Supplementary files (${a.media.length})</summary>${a.media.map((f) => `<a download href="${v}media/${f}">${f}</a>`).join(" · ")}</details>
 <h3>Contributors and provenance</h3><p>${a.people.map((p) => e(p.name) + " · " + e(p.role)).join("<br>")}<br>Original publication · ${date(a.originalDate)}</p>
 <p>${e(a.conflicts)}</p><h3>AI contribution</h3><p>${e(a.ai)}</p><h3>Rights and credit</h3><p>${e(a.rights)}</p></section>
 <section class="notes" id="cite"><h2>Suggested citation</h2><p>${e(citation(a))}</p>
 ${a.doi ? `<a href="https://doi.org/${e(a.doi)}">${e(a.doi)}</a>` : ""}
 <div class="downloads">${links({ [v + "cite.bib"]: "BibTeX", [v + "cite.ris"]: "RIS", [v + "paper.pdf"]: "PDF", [v + "article.json"]: "JSON", [v + "body.md"]: "Markdown" })}</div>
 <h3>Version history</h3>${hist.map((x) => `<p><a href="${ver(x)}">v${x.version} · ${date(x.date)}</a><br>${e(x.change)}</p>`).join("")}</section>
 </div></div></article>${related.length ? `<div class="related"><h2>Related research</h2>${related.map(entry).join("")}</div>` : ""}`;
}
