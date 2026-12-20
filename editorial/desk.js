const el = (id) => document.getElementById(id),
  token = location.hash.slice(1);
history.replaceState(null, "", "/");
let slug = "",
  dirty = false,
  iteration = 0,
  urls = [];
const status = (t) => (el("status").textContent = t);
async function api(action, rest = {}) {
  let r = await fetch("/api", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ action, slug, ...rest }),
  });
  let value = await r.json();
  if (!r.ok) throw Error(value.error || "Session expired");
  return value;
}
const guard = (fn) => async () => {
  try {
    await fn();
  } catch (e) {
    status(e.message);
  }
};
const click = (id, fn) => (el(id).onclick = guard(fn));
async function refresh() {
  let data = await api("index");
  for (let key of ["drafts", "editions"])
    el(key).replaceChildren(
      ...data[key].map((v) => new Option(v, v, false, v === slug)),
    );
}
async function preview() {
  let i = ++iteration,
    body = el("manuscript").value;
  const { html } = await api("preview", { body });
  if (i !== iteration) return;
  let tmp = document.createElement("template");
  tmp.innerHTML = html;
  const used = [];
  for (let x of tmp.content.querySelectorAll("[src]")) {
    const f = x.getAttribute("src").split("/").pop(),
      ext = f.split(".").pop().toLowerCase();
    const data = await api("file", { file: f });
    const type = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      png: "image/png",
      mp3: "audio/mpeg",
      wav: "audio/wav",
      ogg: "audio/ogg",
      mp4: "video/mp4",
      webm: "video/webm",
    }[ext];
    if (!type) throw Error("Unsupported preview");
    const url = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }),
    );
    x.src = url;
    used.push(url);
  }
  if (i !== iteration) {
    used.forEach(URL.revokeObjectURL);
    return;
  }
  urls.forEach(URL.revokeObjectURL);
  urls = used;
  let title = document.createElement("h1");
  try {
    title.textContent = JSON.parse(el("metadata").value).title;
  } catch {
    title.textContent = "Metadata in progress";
  }
  tmp.content.querySelectorAll("a").forEach((x) => x.removeAttribute("href"));
  el("preview").replaceChildren(title, tmp.content);
  window.typesetMusic(el("preview"));
}
function showFiles(files) {
  el("media").replaceChildren();
  for (let file of files) {
    let btn = document.createElement("button");
    btn.textContent = "Remove " + file;
    btn.onclick = guard(async () => {
      if (confirm("Move this file out of the draft?"))
        showFiles(await api("remove", { file }));
    });
    el("media").append(btn, document.createTextNode(" "));
  }
}
async function openDraft(action, s) {
  if (!s || (dirty && !confirm("Discard unsaved edits?"))) return;
  const { a, body, media } = await api(action, { slug: s });
  slug = s;
  dirty = false;
  el("name").textContent = s + " · v" + a.version;
  el("metadata").value = JSON.stringify(a, null, 2);
  el("manuscript").value = body;
  el("editing").hidden = false;
  showFiles(media);
  await refresh();
  status("Private draft · " + s);
  await preview();
}
click("new", () =>
  openDraft("new", prompt("New slug, lowercase with hyphens")),
);
click("load", () => openDraft("get", el("drafts").value));
click("revise", () => openDraft("revise", el("editions").value));
async function save() {
  status(
    await api("save", {
      a: JSON.parse(el("metadata").value),
      body: el("manuscript").value,
    }),
  );
  dirty = false;
}
click("save", save);
click("validate", async () => {
  await save();
  status(await api("validate"));
});
click("backup", async () => {
  if (dirty) await save();
  status("Private backup · " + (await api("backup")));
});
let timer;
for (let k of ["metadata", "manuscript"])
  el(k).oninput = () => {
    dirty = true;
    status("Unsaved edits");
    clearTimeout(timer);
    timer = setTimeout(guard(preview), 350);
  };
el("upload").onchange = guard(async () => {
  let f = el("upload").files[0];
  if (!f) return;
  if (f.size > 25e6) throw Error("File exceeds 25 MB");
  const r = new FileReader();
  r.onload = guard(async () => {
    showFiles(
      await api("upload", { file: f.name, data: r.result.split(",")[1] }),
    );
    el("upload").value = "";
    await preview();
  });
  r.readAsDataURL(f);
});
for (let action of ["schedule", "publish"])
  click(action, async () => {
    await save();
    await api("validate");
    let at =
      action === "schedule"
        ? prompt(
            "UTC release timestamp ending in Z. Keep npm run folio -- watch running.",
          )
        : "";
    if (
      prompt(
        "This releases all draft files publicly. Type " + slug + " to confirm.",
      ) !== slug
    )
      return;
    status("Checking the edition…");
    status(await api(action, { at, confirm: slug }));
    if (action === "publish") {
      el("editing").hidden = true;
      slug = "";
      await refresh();
    }
  });
async function inbox(data = "") {
  const { letters, next } = await api("inbox", { data });
  const area = el("letters");
  area.replaceChildren();
  let close = document.createElement("button");
  close.textContent = "Close letters";
  close.onclick = () => area.replaceChildren();
  area.append(close);
  status(letters.length + " private letters on this page");
  for (let l of letters) {
    let pre = document.createElement("pre");
    pre.textContent =
      new Date(Number(l.slot) * 20000).toLocaleString() +
      "\n" +
      JSON.stringify(l, null, 2);
    let del = document.createElement("button");
    del.textContent = "Delete permanently";
    del.onclick = guard(async () => {
      if (confirm("Permanently delete this letter?")) {
        await api("discard", { slot: l.slot, confirm: l.slot });
        await inbox();
      }
    });
    area.append(pre, del);
  }
  if (next) {
    let btn = document.createElement("button");
    btn.textContent = "Next page";
    btn.onclick = guard(() => inbox(next));
    area.append(btn);
  }
}
click("inbox", () => inbox());
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
guard(async () => {
  await refresh();
  el("desk").hidden = false;
  status(
    "Google owner verified · Local session expires in one hour. Save before closing.",
  );
})();
