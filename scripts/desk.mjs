import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { read, json, site } from "./config.mjs";
import { load, safeFile, render } from "./content.mjs";
export const run = (program, args, opts = {}) =>
  execFileSync(program, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...opts,
  }).trim();
export const git = (...args) => run("git", args);
export const today = () => new Date().toISOString().slice(0, 10);
export const id = (s) => {
  if (!/^[a-z][a-z0-9-]{2,69}$/.test(s) || typeof s !== "string")
    throw Error("Use a short lowercase slug with hyphens");
  return s;
};
export const draft = (s) => ".private/drafts/" + id(s);
export const names = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((x) => !x.startsWith("."))
    : [];
export function latest(s) {
  let dir = "articles/" + id(s);
  return Math.max(0, ...names(dir).map((v) => Number(v.slice(1))));
}
export function save(s, a, body) {
  if (a.slug !== id(s) || typeof body !== "string")
    throw Error("Invalid draft");
  const dir = draft(s);
  fs.mkdirSync(dir + "/media", { recursive: true, mode: 0o700 });
  fs.writeFileSync(dir + "/article.json", JSON.stringify(a, null, 2) + "\n", {
    mode: 0o600,
  });
  fs.writeFileSync(dir + "/body.md", body, { mode: 0o600 });
}
export function get(s) {
  let d = draft(s);
  return {
    a: json(d + "/article.json"),
    body: read(d + "/body.md"),
    media: names(d + "/media"),
  };
}
export function create(s, revise = false) {
  const count = latest(s),
    target = draft(s);
  if (fs.existsSync(target))
    throw Error(
      "Draft already exists. Open it or move it into private storage.",
    );
  if (!!count !== revise)
    throw Error("Select new or revise to match the record.");
  const base = revise ? "articles/" + s + "/v" + count : "templates";
  let a = json(base + "/article.json");
  Object.assign(a, {
    slug: s,
    version: count + 1,
    date: today(),
    originalDate: a.originalDate || today(),
    review: json("templates/review.json"),
    authority: "",
    change: "",
  });
  delete a.doi;
  if (revise) {
    a.status = site.statuses.slice(0, 2);
    delete a.evidence;
  }
  save(s, a, read(base + "/body.md"));
  if (revise && fs.existsSync(base + "/media"))
    fs.cpSync(base + "/media", target + "/media", { recursive: true });
  return get(s);
}
export function assess(s, release = false) {
  const a = load(draft(s), release);
  if (a.version !== latest(s) + 1) throw Error("Unexpected version");
  const html = render(a.body);
  for (const [, file] of html.matchAll(/(?:href|src)="media\/([^"]+)"/g))
    if (!a.media.includes(file)) throw Error("Missing " + file);
  if (a.cover?.startsWith("media/") && !a.media.includes(a.cover.slice(6)))
    throw Error("Missing cover");
  if (a.review.decision !== "release")
    throw Error("Review has not cleared this edition");
  return a;
}
function contents(a, dest) {
  fs.mkdirSync(dest + "/media", { recursive: true });
  for (let file of [
    "article.json",
    "body.md",
    ...a.media.map((f) => "media/" + f),
  ])
    fs.copyFileSync(
      a.dir + "/" + file,
      dest + "/" + file,
      fs.constants.COPYFILE_EXCL,
    );
}
export function stage(s) {
  const a = assess(s, true),
    dest = "articles/" + s + "/v" + a.version;
  if (fs.existsSync(dest)) throw Error("Edition exists");
  contents(a, dest);
  return dest;
}
export function publish(s) {
  const a = assess(s, true);
  if (
    git("status", "--porcelain") ||
    git("branch", "--show-current") !== "main"
  )
    throw Error("Use a clean main checkout");
  if (
    ![
      site.repo + ".git",
      site.repo,
      "git@github.com:BlockchainMD/the-provisional-folio.git",
    ].includes(git("remote", "get-url", "origin"))
  )
    throw Error("Check origin");
  git("fetch", "origin", "main");
  if (git("rev-parse", "HEAD") !== git("rev-parse", "origin/main"))
    throw Error("Sync main first");
  const tag = s + "-v" + a.version,
    dest = stage(s);
  try {
    run(process.execPath, ["scripts/build.mjs"]);
    run("python3", ["scripts/check.py", "--external"]);
  } catch (err) {
    fs.renameSync(dest, ".private/held-" + tag + "-" + Date.now());
    if (!names("articles/" + s).length) fs.rmdirSync("articles/" + s);
    throw Error(
      "Build or links failed. Original draft retained. " +
        (err.stdout || err.message).slice(-500),
    );
  }
  git("add", "--", dest);
  git("commit", "--only", "-m", "Publish " + tag, "--", dest);
  git("tag", tag);
  git("push", "--atomic", "origin", "main", "refs/tags/" + tag);
  fs.mkdirSync(".private/released", { recursive: true, mode: 0o700 });
  fs.renameSync(draft(s), ".private/released/" + tag + "-" + Date.now());
  return "Pushed " + tag + ". Verify the main workflow and the live URL.";
}
export function fingerprint(s) {
  const a = assess(s);
  const h = createHash("sha256");
  for (let f of [
    "article.json",
    "body.md",
    ...a.media.map((k) => "media/" + k),
  ])
    h.update(f).update(fs.readFileSync(a.dir + "/" + f));
  return h.digest("hex");
}
export function schedule(s, at) {
  if (
    !/Z$/.test(at) ||
    !(new Date(at) > new Date()) ||
    assess(s).date !== at.slice(0, 10)
  )
    throw Error("Choose a future UTC timestamp on the stated release date");
  fs.mkdirSync(".private/queue", { recursive: true, mode: 0o700 });
  fs.writeFileSync(
    ".private/queue/" + id(s) + ".json",
    JSON.stringify({ s, at, hash: fingerprint(s) }),
    { flag: "wx", mode: 0o600 },
  );
}
export function tick() {
  for (let file of names(".private/queue")) {
    const f = ".private/queue/" + file,
      { s, at, hash } = json(f);
    if (new Date(at) > new Date()) continue;
    if (fingerprint(s) !== hash)
      throw Error("Review changed scheduled draft " + s);
    console.log(publish(s));
    fs.renameSync(f, ".private/released/" + s + "-" + Date.now() + ".json");
  }
}
export function backup() {
  const dir = ".private/backup-" + Date.now();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  git("bundle", "create", dir + "/history.bundle", "--all");
  git("bundle", "verify", dir + "/history.bundle");
  for (let k of ["drafts", "queue"])
    if (fs.existsSync(".private/" + k))
      fs.cpSync(".private/" + k, dir + "/" + k, { recursive: true });
  return dir;
}
export function restore(dir, out) {
  if (fs.existsSync(out) || !out || out.startsWith("-"))
    throw Error("Choose a new empty destination");
  git("bundle", "verify", dir + "/history.bundle");
  git("clone", "--", dir + "/history.bundle", out);
  fs.mkdirSync(out + "/.private", { mode: 0o700 });
  for (let k of ["drafts", "queue"])
    if (fs.existsSync(dir + "/" + k))
      fs.cpSync(dir + "/" + k, out + "/.private/" + k, { recursive: true });
  git("-C", out, "remote", "set-url", "origin", site.repo + ".git");
  return out;
}
