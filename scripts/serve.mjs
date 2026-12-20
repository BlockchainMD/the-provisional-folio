import fs from "node:fs";
import path from "node:path";
import http from "node:http";
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  svg: "image/svg+xml",
  png: "image/png",
  webp: "image/webp",
  mp3: "audio/mpeg",
  woff2: "font/woff2",
  pdf: "application/pdf",
  json: "application/json",
  xml: "application/xml",
};
export async function serve(dir, port = 0) {
  const s = http.createServer((req, res) => {
    try {
      let u = new URL(req.url, "http://localhost").pathname;
      let f = path.resolve(
        dir,
        "." + u + (u.endsWith("/") ? "index.html" : ""),
      );
      if (!f.startsWith(path.resolve(dir) + "/") || !fs.statSync(f).isFile())
        throw Error();
      res.setHeader(
        "Content-Type",
        types[f.split(".").pop()] || "application/octet-stream",
      );
      res.end(fs.readFileSync(f));
    } catch {
      res.writeHead(404);
      res.end("Missing");
    }
  });
  await new Promise((resolve) => s.listen(port, "127.0.0.1", resolve));
  return { s, url: "http://127.0.0.1:" + s.address().port };
}
