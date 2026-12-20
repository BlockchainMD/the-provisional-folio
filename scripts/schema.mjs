import fs from "node:fs";
import { site } from "./config.mjs";
let text = { type: "string", minLength: 5, pattern: "\\S" },
  word = { ...text, minLength: 1 },
  date = { type: "string", format: "date" };
const array = (items, minItems = 1) => ({
  type: "array",
  items,
  minItems,
  uniqueItems: true,
});
const record = (properties, required = Object.keys(properties)) => ({
  type: "object",
  properties,
  additionalProperties: false,
  required,
});
const core = {
  slug: { type: "string", pattern: "^[a-z][a-z0-9-]{2,69}$" },
  version: { type: "integer", minimum: 1 },
  title: text,
  dek: text,
  claim: text,
  abstract: text,
  date,
  originalDate: date,
  people: array(record({ name: word, role: word })),
  subject: { enum: site.subjects },
  type: { enum: site.types },
  status: array({ enum: site.statuses }),
  concepts: array(word),
  questions: array(text, 0),
  references: array(
    record({
      title: text,
      url: { type: "string", format: "uri", pattern: "^https://" },
    }),
  ),
  change: text,
  rights: text,
  ai: text,
  authority: text,
  conflicts: text,
  review: record({
    mode: text,
    decision: { enum: ["release", "hold", "reject"] },
    findings: record(Object.fromEntries(site.roles.map((k) => [k, text]))),
    unresolved: array(text, 0),
  }),
};
const schema = record(
  {
    ...core,
    cover: {
      type: "string",
      pattern: "^(?:/|media/)[a-zA-Z0-9_-]+\\.(?:webp|jpg|png)$",
    },
    alt: text,
    related: array(word, 0),
    evidence: { type: "object", additionalProperties: text },
    doi: { type: "string", pattern: "^10\\.[0-9]{4,9}/[-a-zA-Z0-9._()/]+$" },
  },
  Object.keys(core),
);
function save(file, v) {
  fs.writeFileSync(
    "templates/" + file + ".json",
    JSON.stringify(v, null, 2) + "\n",
  );
}
save("article.schema", schema);
let a = JSON.parse(fs.readFileSync("articles/chopin-repeat/v1/article.json"));
for (let k of Object.keys(a)) a[k] = "";
delete a.alt;
delete a.cover;
Object.assign(a, {
  version: 1,
  subject: site.subjects[0],
  type: site.types[1],
  people: [{ name: site.editor, role: "" }],
  status: site.statuses.slice(0, 2),
  concepts: [],
  questions: [],
  references: [{ title: "", url: "" }],
  review: {
    mode: "AI-assisted internal review",
    decision: "hold",
    findings: Object.fromEntries(site.roles.map((k) => [k, ""])),
    unresolved: [],
  },
});
save("article", a);
save("review", a.review);
