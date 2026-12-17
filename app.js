const main = document.querySelector("main"),
  menu = document.querySelector("dialog");
const sections = [
  "Home",
  "War in Ukraine",
  "Ukraine",
  "World",
  "Politics",
  "Economy",
  "Analysis",
  "Opinion",
  "Culture",
  "Sport",
];
const lookup = new Map(stories.map((s) => [String(s.id), s]));
const latest = [...stories].sort((a, b) => b.time.localeCompare(a.time));
const url = (c) => (c === "Home" ? "#" : "#section/" + encodeURIComponent(c));
const href = (s) => "#article/" + s.id;
const slot = (name) => latest.filter((s) => s.slot === name);
const desk = (c) =>
  latest.filter(
    (s) =>
      s.desk === c ||
      (c === "War in Ukraine" && s.war) ||
      (c === "Analysis" && s.kind === "Analysis"),
  );
let saved = [];
try {
  const ids = JSON.parse(localStorage.getItem("reading"));
  if (Array.isArray(ids))
    saved = [
      ...new Set(
        ids.filter((i) => Number.isInteger(i) && lookup.has(String(i))),
      ),
    ];
} catch {}
function links(c, all = false) {
  return sections
    .filter((x) => all || !["Ukraine", "Opinion"].includes(x))
    .map(
      (x) =>
        '<a href="' +
        url(x) +
        '" ' +
        (c === x ? 'class="active" aria-current="page"' : "") +
        ">" +
        x +
        "</a>",
    )
    .join("");
}
menu.setAttribute("aria-label", "Sections");
menu.innerHTML =
  '<div class="flex"><b>Sections</b><button aria-label="Close menu" style="font-size:30px">×</button></div>' +
  links(null, true) +
  '<a href="#latest">Latest news</a><a href="#saved">Saved stories</a><a href="#about">About this edition</a>';
menu.onclick = (e) => {
  if (e.target.closest("button,a")) menu.close();
};
function pic(s, lazy = true) {
  if (s.image == null) return "";
  const src =
    typeof s.image === "number"
      ? "media/lead-" + s.image + ".webp"
      : "media/" + s.image + ".webp";
  return (
    "<img " +
    (lazy ? 'loading="lazy"' : "") +
    ' alt="' +
    s.alt +
    '" src="' +
    src +
    '">'
  );
}
const tag = (s) => '<span class="tag">' + s.topic + " · " + s.kind + "</span>";
function stamp(s) {
  const words = [s.deck, ...s.body.filter((x) => typeof x === "string")]
    .join(" ")
    .split(/\s+/).length;
  return (
    '<span class="meta"><time datetime="2026-12-18T' +
    s.time +
    ':00+02:00">' +
    s.time +
    " Kyiv</time> · " +
    Math.ceil(words / 210) +
    " min read</span>"
  );
}
const rows = (list) =>
  list
    .map(
      (s) =>
        '<a class="news" href="' +
        href(s) +
        '"><time>' +
        s.time +
        "</time><span>" +
        s.title +
        "<small>" +
        s.desk +
        " · " +
        s.kind +
        "</small></span></a>",
    )
    .join("");
const card = (s, photo = true) =>
  '<a class="brief" href="' +
  href(s) +
  '">' +
  (photo ? pic(s) : "") +
  tag(s) +
  "<h3>" +
  s.title +
  "</h3>" +
  stamp(s) +
  "</a>";
const bar = (name, target, label = "View all") =>
  '<div class="bar"><h2>' +
  name +
  '</h2><a href="' +
  target +
  '">' +
  label +
  " →</a></div>";
const spread = (s) =>
  '<a class="spread" href="' +
  href(s) +
  '">' +
  pic(s) +
  "<div>" +
  tag(s) +
  "<h3>" +
  s.title +
  "</h3><p>" +
  s.deck +
  "</p>" +
  stamp(s) +
  "</div></a>";
function home() {
  const lead = slot("lead")[0];
  const rail = (side) =>
    '<div class="rail ' +
    side +
    '">' +
    [1, 2].map((n) => card(slot(side + n)[0])).join("") +
    "</div>";
  return (
    '<div class="lead"><a class="feature" href="' +
    href(lead) +
    '">' +
    pic(lead, false) +
    "<div>" +
    tag(lead) +
    "<h1>" +
    lead.title +
    "</h1><p>" +
    lead.deck +
    "</p>" +
    stamp(lead) +
    "</div></a>" +
    rail("left") +
    rail("right") +
    "</div>" +
    bar("Editors’ picks", "#latest", "Latest news") +
    '<div class="quartet">' +
    slot("pick")
      .map((s) => card(s))
      .join("") +
    "</div>" +
    bar("Economy", url("Economy")) +
    '<div class="quartet money">' +
    slot("money")
      .map((s) => card(s, false))
      .join("") +
    "</div>" +
    '<div class="split"><section>' +
    bar("War in Ukraine", url("War in Ukraine"), "Full coverage") +
    '<div class="timeline">' +
    rows(slot("timeline")) +
    "</div></section><section>" +
    bar("World", url("World")) +
    slot("world")
      .map(
        (s) =>
          '<a class="region" href="' +
          url("World") +
          "/" +
          encodeURIComponent(s.topic) +
          '">' +
          s.topic +
          " →</a>" +
          rows([s]),
      )
      .join("") +
    "</section></div>" +
    bar("Culture", url("Culture")) +
    spread(slot("culture")[0]) +
    bar("Analysis", url("Analysis")) +
    spread(slot("essay")[0])
  );
}
function article(s) {
  const related = latest.filter((x) => x !== s);
  const score = (x) =>
    4 * (x.topic === s.topic) +
    2 * (x.desk === s.desk) +
    Number((x.war && s.war) || x.kind === s.kind);
  const credit =
    s.image == null
      ? ""
      : typeof s.image === "number"
        ? " · AI-generated illustration"
        : " · Illustrative photograph via Unsplash";
  return (
    '<article><a class="region" href="' +
    url(s.desk) +
    '">' +
    s.desk +
    " →</a> " +
    tag(s) +
    "<h1>" +
    s.title +
    '</h1><p class="deck">' +
    s.deck +
    "</p>" +
    stamp(s) +
    ' · 18 Dec 2026<div class="actions"><button id="save"></button><button id="share">Copy link</button><button id="size" aria-pressed="false">Larger text</button></div><small>Sample article' +
    credit +
    "</small>" +
    pic(s, false) +
    '<div class="copy">' +
    s.body
      .map((x) =>
        typeof x === "string"
          ? "<p>" + x + "</p>"
          : "<h2>" + x.heading + "</h2>",
      )
      .join("") +
    '</div><div class="note">Editorial note · This sample has no verified reporting sources. <a href="#about">About the edition</a></div></article><h2 class="section">Read next</h2>' +
    rows(related.sort((a, b) => score(b) - score(a)).slice(0, 3))
  );
}
function controls(s) {
  const save = main.querySelector("#save");
  function refresh() {
    save.textContent = saved.includes(s.id)
      ? "Remove from saved"
      : "Save story";
    save.setAttribute("aria-pressed", saved.includes(s.id));
  }
  refresh();
  save.onclick = () => {
    const next = saved.includes(s.id)
      ? saved.filter((i) => i !== s.id)
      : [s.id, ...saved];
    try {
      localStorage.setItem("reading", JSON.stringify(next));
      saved = next;
      refresh();
    } catch {
      save.textContent = "Storage unavailable";
    }
  };
  main.querySelector("#share").onclick = async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(location.href);
      btn.textContent = "Link copied";
    } catch {
      prompt("Copy this link", location.href);
    }
  };
  main.querySelector("#size").onclick = (e) =>
    e.target.setAttribute(
      "aria-pressed",
      main.querySelector(".copy").classList.toggle("large"),
    );
}
function archive(c, topic) {
  const list = desk(c);
  const topics = ["", ...new Set(list.map((s) => s.topic))];
  const filters =
    topics.length < 3
      ? ""
      : '<div class="filters">' +
        topics
          .map(
            (t) =>
              "<a " +
              (t === topic ? 'aria-current="page"' : "") +
              ' href="' +
              url(c) +
              (t ? "/" + encodeURIComponent(t) : "") +
              '">' +
              (t || "All") +
              "</a>",
          )
          .join("") +
        "</div>";
  const visible = list.filter((s) => !topic || s.topic === topic);
  return (
    filters +
    (visible.length
      ? (visible.length > 1
          ? '<p class="kicker">Selected story</p>' +
            spread(visible.find((s) => s.image != null) || visible[0]) +
            '<h2 class="section">All stories · ' +
            visible.length +
            "</h2>"
          : "") + rows(visible)
      : '<a href="' + url(c) + '">Return to section</a>')
  );
}
function decode(v) {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}
function render() {
  const [r, v = "", topic = ""] = location.hash.slice(1).split("/").map(decode);
  const story = r === "article" && lookup.get(v);
  let title = "",
    html = "";
  if (!r) html = home();
  else if (story) {
    title = story.title;
    html = article(story);
  } else if (r === "section" && sections.slice(1).includes(v)) {
    title = v;
    html = archive(v, topic);
  } else if (r === "latest") {
    title = "Latest news";
    html = rows(latest);
  } else if (r === "saved") {
    title = "Saved stories";
    html =
      rows(saved.map((id) => lookup.get(String(id)))) ||
      '<p>Select “Save story” on an article to read it later on this device.</p><a class="region" href="#latest">Explore the latest →</a>';
  } else if (r === "search" || r === "q") {
    title = "Search";
    html =
      '<input type="search" aria-label="Search articles" placeholder="Search by topic or keyword"><div id="results" aria-live="polite"></div>';
  } else if (r === "about") {
    title = "About this edition";
    html =
      '<p>The Kyiv Frontline is an English-language prototype about Ukraine. Stories and publication times are examples dated December 18, 2026. This is a static preview with no live reporting.</p><p>The five lead images are AI illustrations. Other photographs are illustrative stock images. <a class="region" href="https://github.com/berkdemo/kyivfr/blob/main/CREDITS.md">Photo credits</a></p><p>Search covers this edition only. Saved stories stay in this browser.</p>';
  } else {
    title = "Page unavailable";
    html = '<a href="#latest">Browse all stories →</a>';
  }
  document.querySelector("nav div").innerHTML = links(
    story ? story.desk : r ? v : "Home",
  );
  document.querySelector(".loss").hidden =
    !!r && !(r === "section" && v === "War in Ukraine");
  document.querySelector(".topics").hidden = !!r;
  main.innerHTML = r
    ? '<div class="page">' +
      (story ? "" : "<h1>" + title + "</h1>") +
      html +
      "</div>"
    : html;
  document.title = (title ? title + " | " : "") + "The Kyiv Frontline";
  if (story) controls(story);
  const field = main.querySelector("input");
  if (field) {
    field.value = v;
    field.oninput = () => {
      const terms = field.value.trim().toLowerCase().split(/\s+/);
      const found = latest.filter((s) => {
        const hay = [
          s.title,
          s.deck,
          s.topic,
          s.desk,
          s.kind,
          ...s.body.map((x) => x.heading || x),
        ]
          .join(" ")
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
      main.querySelector("#results").innerHTML =
        rows(found) || "<p>No matching stories. Try a shorter search.</p>";
      history.replaceState(
        null,
        "",
        field.value ? "#q/" + encodeURIComponent(field.value) : "#search",
      );
    };
    field.oninput();
  }
  if (r) (field || main).focus({ preventScroll: true });
  scrollTo(0, 0);
}
onhashchange = render;
render();
