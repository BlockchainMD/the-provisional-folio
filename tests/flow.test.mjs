import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inventory, validate, render, safeFile } from "../scripts/content.mjs";
import {
  git,
  create,
  save,
  stage,
  backup,
  restore,
  assess,
  draft,
  schedule,
  tick,
  get,
} from "../scripts/desk.mjs";
import { json, read } from "../scripts/config.mjs";
const slug = "chopin-repeat",
  folder = "articles/" + slug + "/v1/";
test("Evidence, escaping and publication gates", () => {
  const a = json(folder + "article.json"),
    b = read(folder + "body.md");
  validate(a, b);
  assert.throws(() => validate({ ...a, authority: "" }, b));
  assert.throws(() =>
    validate({ ...a, status: [...a.status, "Externally peer-reviewed"] }, b),
  );
  assert.throws(() =>
    validate({ ...a, review: { ...a.review, decision: "hold" } }, b),
  );
  assert.throws(() => validate({ ...a, date: "2099-01-01" }, b));
  assert.throws(() => draft("../../escape"));
  assert.equal(safeFile.test("../abc.pdf"), false);
  assert.equal(safeFile.test("script.html"), false);
  assert.equal(safeFile.test("vector.svg"), false);
  assert.ok(!render("<script>alert(1)</script>").includes("<script>"));
  assert.ok(!render("[test](javascript:alert(1))").includes("href="));
  assert.throws(() => render("![x](https://example.com/test.png)"));
  assert.match(render("$a^2+b^2$"), /katex/);
  assert.ok(inventory().length >= 2);
});
test("Private draft to two releases and recovery from a Git bundle, local fixture only", () => {
  const cwd = process.cwd(),
    scratch = fs.mkdtempSync(path.join(os.tmpdir(), "folio-flow-"));
  const a = json(folder + "article.json"),
    body = read(folder + "body.md");
  try {
    fs.cpSync("templates", scratch + "/templates", { recursive: true });
    fs.cpSync(folder + "media", scratch + "/source", { recursive: true });
    process.chdir(scratch);
    git("init", "-b", "main");
    git("config", "user.name", "Local QA");
    git("config", "user.email", "local@example.invalid");
    create(slug);
    assert.throws(() => assess(slug));
    fs.cpSync("source", draft(slug) + "/media", { recursive: true });
    save(slug, a, body);
    let v1 = stage(slug);
    git("add", v1);
    git("commit", "-m", "Local first edition");
    fs.renameSync(draft(slug), "saved");
    let revision = create(slug, true);
    assert.equal(revision.a.version, 2);
    assert.throws(() => stage(slug));
    const next = {
      ...a,
      version: 2,
      change: "Revised for local recovery test",
    };
    save(slug, next, body + "\n\nSecond local version.");
    let v2 = stage(slug);
    git("add", v2);
    git("commit", "-m", "Local second edition");
    assert.deepEqual(
      inventory()[0].map((a) => a.version),
      [1, 2],
    );
    create("unreleased");
    save(
      "unreleased",
      { ...a, slug: "unreleased", date: "2099-02-03" },
      body.replace(":::demo chopin", "Figure omitted"),
    );
    fs.cpSync("source", draft("unreleased") + "/media", { recursive: true });
    schedule("unreleased", "2099-02-03T12:00:00Z");
    tick();
    assert.equal(fs.existsSync("articles/unreleased"), false);
    const copy = backup();
    restore(copy, "recovered");
    for (let v of [v1, v2])
      assert.equal(read(v + "/body.md"), read("recovered/" + v + "/body.md"));
    assert.equal(
      read("recovered/" + draft("unreleased") + "/body.md"),
      get("unreleased").body,
    );
    assert.throws(() => restore(copy, "recovered"));
  } finally {
    process.chdir(cwd);
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});
