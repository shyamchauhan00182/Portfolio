const $ = (s, r = document) => r.querySelector(s);
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const safe = u => (/^https?:\/\//i.test(u || "") ? u : null);
const file = f => (f ? "/static/uploads/" + encodeURIComponent(f) : null);
const list = s => (s || "").split(",").map(x => x.trim()).filter(Boolean);

function link(text, href, cls) { const a = el("a", cls, text); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }

function tilt(card) { // 3D hover effect
  card.addEventListener("mousemove", e => {
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(10px)`;
  });
  card.addEventListener("mouseleave", () => { card.style.transform = ""; });
}

function render(d) {
  const p = d.profile;
  document.querySelectorAll("[data-t]").forEach(n => { n.textContent = p[n.dataset.t] || ""; });
  document.title = (p.name || "Portfolio") + " | Portfolio";
  $("#year").textContent = new Date().getFullYear();

  const ph = $("#photo");
  if (file(p.photo)) { const i = el("img"); i.src = file(p.photo); i.alt = p.name; ph.innerHTML = ""; ph.append(i); }
  else $("#initials").textContent = (p.name || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

  const rb = $("#resumeBtn");
  if (file(p.resume)) { rb.href = file(p.resume); rb.target = "_blank"; }
  else rb.onclick = e => { // no PDF uploaded: build a simple text resume
    e.preventDefault();
    const t = [p.fullname, p.title, "", "Email: " + p.email, "Phone: " + p.phone, "Address: " + p.address, "", "OBJECTIVE", p.objective, "",
      "EDUCATION", ...d.education.map(x => `- ${x.degree} ${x.course}, ${x.college || x.school} (${x.year}) ${x.grade}`), "",
      "SKILLS", ...d.skills.map(s => `- ${s.name}: ${s.level}%`), "", "PROJECTS", ...d.projects.map(x => `- ${x.title}: ${x.description} [${x.tech}]`)].join("\n");
    const a = el("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/plain" })); a.download = "Resume.txt"; a.click();
  };

  const tags = $("#interests"); tags.innerHTML = ""; list(p.interests).forEach(i => tags.append(el("span", "tag", i)));

  const edu = $("#eduList"); edu.innerHTML = "";
  d.education.forEach(x => {
    const it = el("div", "tl-item reveal"), c = el("div", "card");
    c.append(el("span", "chip", x.year || ""), el("h3", "", [x.degree, x.course].filter(Boolean).join(" - ")), el("p", "", x.college || x.school || ""));
    if (x.college && x.school) c.append(el("p", "muted", x.school));
    if (x.grade) c.append(el("p", "", "Score: " + x.grade));
    if (x.semester) c.append(el("p", "muted", "Current: " + x.semester));
    it.append(c); edu.append(it);
  });

  const sk = $("#skillList"); sk.innerHTML = "";
  d.skills.forEach(s => {
    const lv = Math.max(0, Math.min(100, +s.level || 0)), c = el("div", "card skill reveal"), top = el("div", "row");
    top.append(el("h3", "", s.name), el("span", "", lv + "%"));
    const bar = el("div", "bar"), fill = el("i"); fill.dataset.w = lv; bar.append(fill); c.append(top, bar); tilt(c); sk.append(c);
  });

  const pj = $("#projList"); pj.innerHTML = "";
  d.projects.forEach(x => {
    const c = el("article", "card proj reveal"), im = el("div", "thumb");
    if (file(x.image)) { const i = el("img"); i.src = file(x.image); i.alt = x.title; i.loading = "lazy"; im.append(i); } else im.textContent = "</>";
    const t = el("div", "tags"); list(x.tech).forEach(k => t.append(el("span", "tag", k)));
    const l = el("div", "links");
    if (safe(x.github)) l.append(link("GitHub", x.github, "btn small ghost"));
    if (safe(x.live)) l.append(link("Live Demo", x.live, "btn small"));
    c.append(im, el("h3", "", x.title), el("p", "muted", x.description), t, l); tilt(c); pj.append(c);
  });

  const ct = $("#certList"); ct.innerHTML = "";
  d.certificates.forEach(x => {
    const c = el("div", "card cert reveal"), f = file(x.file), isPdf = /\.pdf$/i.test(x.file || "");
    const im = el("div", "thumb");
    if (f && !isPdf) { const i = el("img"); i.src = f; i.alt = x.title; i.loading = "lazy"; im.append(i); im.onclick = () => { $("#lightbox img").src = f; $("#lightbox").classList.add("on"); }; im.style.cursor = "zoom-in"; }
    else im.textContent = isPdf ? "PDF" : "\u2605";
    c.append(im, el("h3", "", x.title), el("p", "muted", [x.issuer, x.year].filter(Boolean).join(" \u00b7 ")));
    if (f && isPdf) c.append(link("Open PDF", f, "btn small"));
    tilt(c); ct.append(c);
  });

  const cl = $("#contactLinks"); cl.innerHTML = "";
  if (p.email) cl.append(link("Email: " + p.email, "mailto:" + p.email, "btn ghost"));
  if (p.phone) cl.append(link("Phone: " + p.phone, "tel:" + p.phone.replace(/[^\d+]/g, ""), "btn ghost"));
  [["LinkedIn", p.linkedin], ["GitHub", p.github], ["Instagram", p.instagram]].forEach(([n, u]) => { if (safe(u)) cl.append(link(n, u, "btn ghost")); });

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in"); const f = $("i", e.target); if (f) f.style.width = f.dataset.w + "%"; io.unobserve(e.target);
  }), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(n => io.observe(n));
}

fetch("/api/data").then(r => r.json()).then(render).catch(() => { document.body.insertAdjacentHTML("afterbegin", "<p style='padding:2rem'>Could not load data. Is the Flask server running?</p>"); });

$("#burger").onclick = () => $("#menu").classList.toggle("open");
document.querySelectorAll("#menu a").forEach(a => a.onclick = () => $("#menu").classList.remove("open"));
addEventListener("scroll", () => $("#nav").classList.toggle("solid", scrollY > 40), { passive: true });
$("#lightbox").onclick = () => $("#lightbox").classList.remove("on");

$("#form").onsubmit = async e => {
  e.preventDefault(); const f = e.target, m = $("#formMsg"); m.textContent = "Sending...";
  try {
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error);
    m.textContent = "Thank you! Your message was sent."; f.reset();
  } catch (err) { m.textContent = err.message || "Something went wrong."; }
};
