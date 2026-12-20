const $ = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
$("#theme")?.addEventListener("click", () => {
  const r = document.documentElement;
  r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("folio-mode", r.dataset.theme);
  } catch {}
});
$("#menu")?.addEventListener("click", (ev) => {
  let on = $("header nav").classList.toggle("open");
  ev.currentTarget.setAttribute("aria-expanded", on);
});
for (const box of all(".experiment")) {
  let c = box.dataset.demo === "chopin";
  function draw(i) {
    let plot = box.querySelector(".plot"),
      out = box.querySelector("output");
    box
      .querySelectorAll("button")
      .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    if (c) {
      let n = i ? 16 : 37,
        k = i ? 13 : 30;
      plot.innerHTML = Array.from(
        { length: n },
        (_, j) => '<i class="' + (j < k ? "filled" : "") + '"></i>',
      ).join("");
      out.textContent =
        k + " of " + n + " agree (" + ((100 * k) / n).toFixed(1) + "%).";
    } else {
      let counts = i ? [5315, 4883] : [5512, 5833];
      plot.innerHTML = counts
        .map(
          (x, j) =>
            `<label>Violin ${j ? "II" : "I"} <meter min="0" max="6000" value="${x}"></meter> ${x.toLocaleString("en-US")}</label>`,
        )
        .join("");
      out.textContent = i
        ? "Violin I leads by 432 starts."
        : "Violin II leads by 321 starts.";
    }
  }
  box.querySelectorAll("button").forEach((b, i) => (b.onclick = () => draw(i)));
  draw(0);
}
for (const clip of all("audio,video"))
  clip.onplay = () =>
    all("audio,video").forEach((x) => {
      if (x !== clip) x.pause();
    });
if ($("#query")) {
  const items = all("[data-entry]");
  function filter() {
    const terms = $("#query").value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (let item of items) {
      let show =
        terms.every((k) => item.dataset.entry.includes(k)) &&
        (!$("#subject").value || item.dataset.subject === $("#subject").value);
      item.hidden = !show;
      count += Number(show);
    }
    $("#count").textContent = count
      ? count + " " + (count === 1 ? "result" : "results")
      : "No matches. Try a different title or subject.";
  }
  $("#query").oninput = filter;
  $("#subject").onchange = filter;
  filter();
}
if ($("#graph")) {
  for (let b of all("#graph button"))
    b.onclick = () => {
      for (let item of all("[data-concepts]"))
        item.parentElement.classList.toggle(
          "muted",
          !JSON.parse(item.dataset.concepts).includes(b.textContent),
        );
      all("#graph button").forEach((x) =>
        x.setAttribute("aria-pressed", x === b),
      );
    };
}
if ($("#letter")) {
  let f = $("#letter"),
    state = $("#feedback"),
    params = new URLSearchParams(location.search);
  for (let key of ["kind", "article"])
    if ([...f.elements[key].options].some((o) => o.value === params.get(key)))
      f.elements[key].value = params.get(key);
  const start = Date.now();
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    if (f.elements.company.value || Date.now() - start < 3000) {
      state.textContent = "Please take a moment to review your message.";
      return;
    }
    let fields = {};
    for (let key of ["kind", "article", "message", "credit", "reply"])
      fields[key] = { stringValue: f.elements[key].value.trim() };
    fields.consent = { booleanValue: f.elements.consent.checked };
    if (fields.message.stringValue.length < 30) {
      state.textContent = "Please include at least 30 characters.";
      return;
    }
    let submit = f.querySelector("button");
    submit.disabled = true;
    state.textContent = "Sending…";
    try {
      const res = await fetch(
        "https://firestore.googleapis.com/v1/projects/the-provisional-record/databases/(default)/documents/letters?documentId=" +
          Math.floor(Date.now() / 20000),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fields }),
          credentials: "omit",
        },
      );
      if (!res.ok) throw Error();
      f.reset();
      state.textContent =
        "Received privately. Thank you for writing to the editor.";
    } catch {
      state.textContent =
        "Delivery unconfirmed. Check your clock and connection. The inbox accepts one letter every 20 seconds. Please wait before retrying.";
    } finally {
      submit.disabled = false;
    }
  };
}
