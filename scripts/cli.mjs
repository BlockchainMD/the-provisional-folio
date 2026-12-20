import {
  create,
  assess,
  backup,
  restore,
  schedule,
  tick,
  publish,
  draft,
} from "./desk.mjs";
import { site } from "./config.mjs";
import fs from "node:fs";
process.umask(0o077);
let [action, s, arg] = process.argv.slice(2);
try {
  switch (action) {
    case "new":
    case "revise":
      create(s, action === "revise");
      console.log(draft(s));
      break;
    case "validate":
      assess(s);
      console.log("Pass");
      break;
    case "publish":
      console.log(publish(s));
      break;
    case "schedule":
      schedule(s, arg);
      console.log("Queued. Run the private scheduler on this machine.");
      break;
    case "tick":
      tick();
      break;
    case "watch":
      tick();
      setInterval(tick, 60000);
      break;
    case "backup":
      console.log(backup());
      break;
    case "restore":
      console.log(restore(s, arg));
      break;
    case "deposit": {
      const a = assess(s);
      if (!a.evidence?.humanResearch || !a.evidence?.archiveRights)
        throw Error(
          "Document underlying human-conducted research and rights first",
        );
      const data = {
        metadata: {
          title: a.title,
          description: a.abstract + "\nAI disclosure: " + a.ai,
          upload_type: "publication",
          publication_type: "preprint",
          publication_date: a.date,
          version: String(a.version),
          keywords: a.concepts,
          related_identifiers: [
            {
              identifier: site.origin + "/research/" + s + "/",
              relation: "isIdenticalTo",
              scheme: "url",
            },
          ],
        },
      };
      fs.writeFileSync(
        ".private/" + s + "-deposit-review.json",
        JSON.stringify(data, null, 2),
      );
      console.log(
        "Local metadata only. Require accountable human creators, license, current eligibility and separate authorization before deposit.",
      );
      break;
    }
    default:
      throw Error(
        "Choose new, revise, validate, publish, schedule, tick, watch, backup, restore or deposit",
      );
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
