import fs from "node:fs";
import MarkdownIt from "markdown-it";
import texmath from "markdown-it-texmath";
import katex from "katex";
import hljs from "highlight.js";
import Ajv from "ajv";
import formats from "ajv-formats";
import { read, json, site, esc as e } from "./config.mjs";
const check = formats(new Ajv({ allErrors: true })).compile(
  json("templates/article.schema.json"),
);
export const safeFile =
  /^[a-zA-Z0-9][\w.-]{0,100}\.(?:png|webp|jpe?g|mp3|ogg|wav|mp4|webm|pdf|txt|csv|tsv|json|zip|abc|musicxml|mid|py|r)$/i;
export function validate(a, b, release = true) {
  if (!check(a))
    throw Error(
      check.errors.map((i) => i.instancePath + " " + i.message).join("\n"),
    );
  if (a.date < a.originalDate) throw Error("Publication predates original");
  if (
    release &&
    (a.review.decision !== "release" ||
      a.date > new Date().toISOString().slice(0, 10))
  )
    throw Error("Review incomplete or future date");
  if (!a.status.includes(site.statuses[0]))
    throw Error("Missing publication status");
  if (!!a.alt !== !!a.cover) throw Error("Cover and alt text must be paired");
  for (let s of a.status.slice())
    if (site.statuses.indexOf(s) >= 4 && !a.evidence?.[s])
      throw Error("Document evidence for " + s);
  if (a.doi && !a.evidence?.doi)
    throw Error("Verify DOI resolution and record identity");
  if (
    !b.includes("## ") ||
    b.trim().length < 120 ||
    b.trim() === read("templates/body.md").trim() ||
    /\b(TODO|FIXME|TBD)\b/.test(JSON.stringify(a) + b)
  )
    throw Error("Unfinished manuscript");
  if ((b.match(/^## /gm) || []).length < 2) throw Error("Add sections");
  if (
    /^:::demo /m.test(b) &&
    !["chopin-repeat", "beethoven-op130"].includes(a.slug)
  )
    throw Error("Register a reviewed demonstration first");
  if (
    /(?:^|\s)(?:AIza[\w-]{35}|gh[pousr]_\w{25,}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(
      b + " " + JSON.stringify(a),
    )
  )
    throw Error("Possible secret");
}
export function load(dir, release = true) {
  const a = json(dir + "/article.json"),
    body = read(dir + "/body.md");
  validate(a, body, release);
  const media = fs.existsSync(dir + "/media")
    ? fs.readdirSync(dir + "/media").sort()
    : [];
  for (let f of media)
    if (
      !safeFile.test(f) ||
      !fs.lstatSync(dir + "/media/" + f).isFile() ||
      fs.statSync(dir + "/media/" + f).size > 25e6
    )
      throw Error("Invalid supplement " + f);
  return { ...a, body, dir, media };
}
export function inventory() {
  const all = [];
  for (const name of fs.readdirSync("articles").sort()) {
    if (!/^[a-z][a-z0-9-]+$/.test(name)) throw Error("Invalid article folder");
    const folders = fs
      .readdirSync("articles/" + name)
      .sort((a, b) => +a.slice(1) - b.slice(1));
    let versions = folders.map((v, i) => {
      const a = load("articles/" + name + "/" + v);
      if (a.slug !== name || a.version !== i + 1 || v !== "v" + a.version)
        throw Error("Non-contiguous versions " + name);
      return a;
    });
    if (
      versions.some(
        (a, i) =>
          i > 0 &&
          (a.date < versions[i - 1].date ||
            a.originalDate !== versions[0].originalDate),
      )
    )
      throw Error("Invalid chronology");
    all.push(versions);
  }
  return all.sort(
    (x, y) =>
      y.at(-1).date.localeCompare(x.at(-1).date) ||
      y[0].slug.localeCompare(x[0].slug),
  );
}
const md = new MarkdownIt({
  html: false,
  highlight: (s, l) =>
    hljs.getLanguage(l) ? hljs.highlight(s, { language: l }).value : e(s),
});
md.use(texmath, {
  engine: katex,
  delimiters: "dollars",
  katexOptions: {
    trust: false,
    throwOnError: true,
    maxExpand: 300,
    maxSize: 12,
  },
});
md.renderer.rules.image = (tokens, i, opts, env) => {
  const t = tokens[i],
    s = t.attrGet("src");
  if (!/^media\/[\w.-]+\.(png|webp|jpe?g)$/i.test(s) || !t.content)
    throw Error("Inline images require local media/ path and alt text");
  return `<img loading="lazy" src="${env.base + e(s)}" alt="${e(t.content)}">`;
};
const link =
  md.renderer.rules.link_open || ((t, i, o, _, r) => r.renderToken(t, i, o));
md.renderer.rules.link_open = (t, i, o, env, r) => {
  let h = t[i].attrGet("href");
  if (!/^(?:https:\/\/|\/(?![\\/])|#|media\/[\w.-]+$)/.test(h))
    throw Error("Use HTTPS or local links");
  if (h.startsWith("media/")) t[i].attrSet("href", env.base + h);
  return link(t, i, o, env, r);
};
const fence = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, i, ...rest) => {
  const token = tokens[i];
  if (token.info.trim() === "abc") {
    if (!/^K:/m.test(token.content) || token.content.length > 18000)
      throw Error("Check ABC key and length");
    return `<div class="abc" role="img" aria-label="${e(token.content.match(/^T:\s*(.*)/m)?.[1] || "Musical notation")}">${e(token.content)}</div>`;
  }
  if (token.info.trim() === "chart") {
    const { caption, rows } = JSON.parse(token.content);
    if (
      !caption ||
      !rows?.length ||
      !rows.every(
        ([k, v]) => typeof k === "string" && Number.isFinite(v) && v >= 0,
      )
    )
      throw Error("Invalid chart rows");
    const max = Math.max(1, ...rows.map((r) => r[1]));
    return `<figure class="experiment"><figcaption>${e(caption)}</figcaption>${rows.map(([k, v]) => `<div class="bar"><span>${e(k)}</span><meter max="${max}" value="${v}"></meter>${v}</div>`).join("")}</figure>`;
  }
  return fence(tokens, i, ...rest);
};

export function demo(id) {
  const c = id === "chopin";
  return `<figure class="experiment" data-demo="${id}"><figcaption>${c ? "Do the directions agree?" : "Which violin leads?"}</figcaption>
 <div class="switch">${(c ? ["All changes", "Both over 5%"] : ["Große Fuge", "Allegro"]).map((s, i) => `<button type="button" aria-pressed="${!i}">${s}</button>`).join("")}</div>
 <div class="plot" aria-hidden="true"></div><output aria-live="polite">${c ? "30 of 37 agree across the two changes." : "The second violin leads by 321 starts."}</output>
 <small>${c ? "One dot per recording. Filled dots agree." : "Written starts across all six movements."}</small></figure>`;
}
export function render(body, base = "") {
  return body
    .replace(/^(:::[^\n]*)$/gm, "\n$1\n")
    .split(/\n{2,}(?=:::)|(?<=^:::[^\n]{1,500})\n{2,}/m)
    .map((chunk) => {
      if (!chunk.trimStart().startsWith(":::"))
        return md.render(chunk, { base });
      let [type, file, ...label] = chunk.trim().split(/\s+/);
      if (type === ":::demo" && ["chopin", "beethoven"].includes(file))
        return demo(file);
      if (
        ![":::audio", ":::video"].includes(type) ||
        !safeFile.test(file) ||
        !label.length
      )
        throw Error("Invalid media directive");
      const tag = type.slice(3);
      return `<figure class="clip"><figcaption>${e(label.join(" "))}</figcaption><${tag} controls preload="none" aria-label="${e(label.join(" "))}" src="${base}media/${e(file)}"></${tag}></figure>`;
    })
    .join("");
}
