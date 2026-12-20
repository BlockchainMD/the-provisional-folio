import http from "node:http";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { site, read } from "./config.mjs";
import {
  get,
  create,
  save,
  assess,
  names,
  publish,
  backup,
  run,
  draft,
  schedule,
} from "./desk.mjs";
import { render, safeFile } from "./content.mjs";
process.umask(0o077);
const project = site.project;
const db =
  "https://firestore.googleapis.com/v1/projects/" +
  project +
  "/databases/(default)/documents/letters";
function owner() {
  const account = run("gcloud", ["config", "get-value", "account"]);
  const policy = JSON.parse(
    run("gcloud", [
      "projects",
      "get-iam-policy",
      project,
      "--account=" + account,
      "--format=json",
    ]),
  );
  if (
    !policy.bindings.some(
      (b) =>
        b.role === "roles/owner" &&
        !b.condition &&
        b.members.includes("user:" + account),
    )
  )
    throw Error("Google project owner required");
  return account;
}
async function mail(account, item = "", method = "GET") {
  let token = run("gcloud", [
    "auth",
    "print-access-token",
    "--account=" + account,
  ]);
  const r = await fetch(db + item, {
    method,
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
  });
  if (!r.ok) throw Error("Inbox request failed (" + r.status + ")");
  return r.json();
}
export async function start() {
  const account = owner();
  const secret = randomBytes(32).toString("hex"),
    expires = Date.now() + 3600000;
  let host;
  const s = http.createServer(async (req, res) => {
    const answer = (code, body, type = "application/json") => {
      res.writeHead(code, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Content-Security-Policy":
          "default-src 'none'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob:; media-src blob:; connect-src 'self'; frame-ancestors 'none'; form-action 'none'",
      });
      res.end(type === "application/json" ? JSON.stringify(body) : body);
    };
    if (req.headers.host !== host || Date.now() > expires)
      return answer(403, {});
    const u = req.url;
    const assets = {
      "/abc.js": [
        "node_modules/abcjs/dist/abcjs-basic-min.js",
        "text/javascript",
      ],
      "/blocks.js": ["public/blocks.js", "text/javascript"],
      "/": ["editorial/desk.html", "text/html; charset=utf-8"],
      "/desk.js": ["editorial/desk.js", "text/javascript"],
      "/style.css": ["public/style.css", "text/css"],
      "/mark.svg": ["public/mark.svg", "image/svg+xml"],
      "/math.css": ["node_modules/katex/dist/katex.min.css", "text/css"],
    };
    if (req.method === "GET" && Object.hasOwn(assets, u))
      return answer(200, read(assets[u][0]), assets[u][1]);
    if (req.method === "GET" && /^\/fonts\/[\w-]+\.woff2$/.test(u)) {
      const f = (u.includes("KaTeX") ? "node_modules/katex/dist" : "dist") + u;
      if (fs.existsSync(f))
        return answer(200, fs.readFileSync(f), "font/woff2");
    }
    if (
      u !== "/api" ||
      req.method !== "POST" ||
      req.headers.origin !== "http://" + host ||
      req.headers.authorization !== "Bearer " + secret ||
      req.headers["content-type"] !== "application/json"
    )
      return answer(403, { error: "Access denied" });
    try {
      let chunks = [],
        len = 0;
      for await (let part of req) {
        len += part.length;
        if (len > 36e6) throw Error("Request too large");
        chunks.push(part);
      }
      const { action, slug, a, body, file, data, at, slot, confirm } =
        JSON.parse(Buffer.concat(chunks));
      let result;
      if (
        ["publish", "inbox", "discard", "schedule", "backup"].includes(
          action,
        ) &&
        owner() !== account
      )
        throw Error("Owner changed");
      switch (action) {
        case "index":
          result = {
            drafts: names(".private/drafts"),
            editions: names("articles"),
            subjects: site.subjects,
            types: site.types,
            statuses: site.statuses,
          };
          break;
        case "get":
          result = get(slug);
          break;
        case "new":
        case "revise":
          result = create(slug, action === "revise");
          break;
        case "preview":
          result = { html: render(body) };
          break;
        case "save":
          save(slug, a, body);
          result = "Saved privately";
          break;
        case "validate":
          assess(slug);
          result = "Article schema and review passed";
          break;
        case "upload":
        case "file":
        case "remove": {
          if (!safeFile.test(file))
            throw Error("Unsupported file name or type");
          let target = draft(slug) + "/media/" + file;
          if (action === "file") {
            result = fs.readFileSync(target).toString("base64");
            break;
          }
          if (action === "remove") {
            const bin = ".private/removed/";
            fs.mkdirSync(bin, { recursive: true });
            fs.renameSync(target, bin + Date.now() + "-" + file);
          } else {
            let buf = Buffer.from(data, "base64");
            if (buf.length > 25e6) throw Error("25 MB limit");
            fs.writeFileSync(target, buf, { flag: "wx" });
          }
          result = get(slug).media;
          break;
        }
        case "publish":
        case "schedule":
          if (confirm !== slug) throw Error("Confirm the exact slug");
          if (action === "publish") result = publish(slug);
          else {
            schedule(slug, at);
            result = "Queued locally. Keep the private scheduler running.";
          }
          break;
        case "backup":
          result = backup();
          break;
        case "inbox": {
          const next = (data && encodeURIComponent(data)) || "";
          const resp = await mail(account, "?pageSize=30&pageToken=" + next);
          result = {
            next: resp.nextPageToken,
            letters: (resp.documents || []).map((d) => ({
              slot: d.name.split("/").at(-1),
              ...Object.fromEntries(
                Object.entries(d.fields).map(([k, x]) => [
                  k,
                  x.stringValue ?? x.booleanValue,
                ]),
              ),
            })),
          };
          break;
        }
        case "discard":
          if (!/^\d{5,12}$/.test(slot) || confirm !== slot)
            throw Error("Confirm the letter");
          await mail(account, "/" + slot, "DELETE");
          result = "Letter deleted";
          break;
        default:
          throw Error("Unknown operation");
      }
      answer(200, result);
    } catch (err) {
      answer(400, { error: err.message.slice(0, 800) });
    }
  });
  await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
  host = "127.0.0.1:" + s.address().port;
  const timer = setTimeout(() => s.close(), 3600000);
  timer.unref();
  return { s, url: "http://" + host + "/#" + secret };
}
if (process.argv[1]?.endsWith("/admin.mjs")) {
  const { url } = await start();
  if (process.platform === "darwin") {
    spawn("open", [url], { stdio: "ignore" });
    console.log(
      "Google owner verified. Opened the private desk for one hour. Press Ctrl+C to end sooner.",
    );
  } else console.log("Private local session. Keep this link private.", url);
}
