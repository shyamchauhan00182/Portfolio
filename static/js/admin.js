const app = document.getElementById("app");
const h = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) { if (k.startsWith("on")) e[k] = a[k]; else e.setAttribute(k, a[k]); } c.flat().forEach(x => e.append(x)); return e; };
async function api(url, opt = {}) {
  const r = await fetch(url, opt); let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error(j.error || "Error"); return j;
}
const post = (u, b) => api(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
const IMG = ".jpg,.jpeg,.png,.webp", PDF = ".pdf", ANY = ".jpg,.jpeg,.png,.webp,.pdf";

const S = {
  profile: { label: "Profile & About", obj: 1, f: [["name", "Display name"], ["title", "Headline"], ["intro", "Small tag line"], ["description", "Home description", "t"], ["photo", "Profile photo", "f", IMG], ["resume", "Resume (PDF)", "f", PDF], ["fullname", "Full name"], ["dob", "Date of birth"], ["address", "Address"], ["objective", "Career objective", "t"], ["about", "Personal introduction", "t"], ["interests", "Interests & hobbies (comma separated)"], ["goals", "Career goals", "t"], ["email", "Email"], ["phone", "Phone"], ["linkedin", "LinkedIn URL"], ["github", "GitHub URL"], ["instagram", "Instagram URL"]] },
  education: { label: "Education", f: [["school", "School name"], ["college", "College name"], ["course", "Course name"], ["degree", "Degree"], ["year", "Academic year"], ["grade", "Percentage / CGPA"], ["semester", "Current semester"]] },
  skills: { label: "Skills", f: [["name", "Skill name"], ["level", "Level (0-100)", "n"]] },
  projects: { label: "Projects", f: [["title", "Title"], ["description", "Description", "t"], ["tech", "Technologies (comma separated)"], ["image", "Screenshot", "f", IMG], ["github", "GitHub link"], ["live", "Live project link"]] },
  certificates: { label: "Certificates", f: [["title", "Title"], ["issuer", "Issued by"], ["year", "Year"], ["file", "Certificate (image or PDF)", "f", ANY]] },
};
let data = {}, tab = "profile";

function note(text, bad) { const n = document.getElementById("note"); n.textContent = text; n.className = bad ? "note bad" : "note"; setTimeout(() => (n.textContent = ""), 3500); }

function field(item, [k, label, type, accept]) {
  const w = h("label", {}, label);
  if (type === "f") {
    const show = h("small", {}, item[k] || "No file"), inp = h("input", { type: "file", accept });
    inp.onchange = async () => {
      const fd = new FormData(); fd.append("file", inp.files[0]);
      try { const j = await api("/api/admin/upload", { method: "POST", body: fd }); item[k] = j.file; show.textContent = j.file + " (click Save to keep)"; }
      catch (e) { note(e.message, 1); }
    };
    w.append(inp, h("br"), show, " ", h("button", { type: "button", class: "btn small ghost", onclick: () => { item[k] = ""; show.textContent = "No file"; } }, "Remove file")); return w;
  }
  const inp = type === "t" ? h("textarea", { rows: 3 }) : h("input", { type: type === "n" ? "number" : "text", min: 0, max: 100 });
  inp.value = item[k] ?? "";
  inp.oninput = e => (item[k] = type === "n" ? +e.target.value : e.target.value);
  w.append(inp); return w;
}

function section(key) {
  const s = S[key], box = h("div"), listBox = h("div");
  const draw = () => {
    listBox.innerHTML = "";
    if (s.obj) listBox.append(h("div", { class: "card" }, s.f.map(f => field(data[key], f))));
    else {
      data[key].forEach((it, i) => listBox.append(h("div", { class: "card" }, s.f.map(f => field(it, f)), h("button", { class: "btn small danger", onclick: () => { data[key].splice(i, 1); draw(); } }, "Delete this item"))));
      listBox.append(h("button", { class: "btn ghost", onclick: () => { data[key].push({}); draw(); } }, "+ Add new"), " ");
    }
  };
  draw();
  box.append(listBox, h("button", { class: "btn", onclick: async () => { try { await post("/api/admin/" + key, data[key]); note("Saved successfully."); } catch (e) { note(e.message, 1); } } }, "Save " + s.label));
  return box;
}

async function messages() {
  const box = h("div"), rows = await api("/api/admin/messages");
  if (!rows.length) box.append(h("p", { class: "muted" }, "No messages yet."));
  rows.forEach(m => box.append(h("div", { class: "card" }, h("h3", {}, m.name + " (" + m.email + ")"), h("p", {}, m.message), h("small", {}, m.created), h("br"),
    h("button", { class: "btn small danger", onclick: async () => { await api("/api/admin/messages/" + m.id, { method: "DELETE" }); show(); } }, "Delete"))));
  return box;
}

function account() {
  const o = h("input", { type: "password" }), n = h("input", { type: "password" });
  return h("div", { class: "card" }, h("h3", {}, "Change password"), h("label", {}, "Old password", o), h("label", {}, "New password (min 6 characters)", n),
    h("button", { class: "btn", onclick: async () => { try { await post("/api/admin/password", { old: o.value, new: n.value }); note("Password changed."); o.value = n.value = ""; } catch (e) { note(e.message, 1); } } }, "Update password"));
}

async function show() {
  app.innerHTML = "";
  const tabs = h("div", { class: "tabs" }, [...Object.keys(S), "messages", "account"].map(k =>
    h("button", { class: "btn small " + (k === tab ? "" : "ghost"), onclick: () => { tab = k; show(); } }, S[k] ? S[k].label : k[0].toUpperCase() + k.slice(1))));
  app.append(h("div", { class: "row" }, h("h1", {}, "Admin Dashboard"), h("span", {}, h("a", { class: "btn small ghost", href: "/" }, "View site"),
    h("button", { class: "btn small danger", onclick: async () => { await api("/api/logout", { method: "POST" }); start(); } }, "Log out"))), tabs, h("p", { id: "note", class: "note" }));
  app.append(tab === "messages" ? await messages() : tab === "account" ? account() : section(tab));
}

async function start() {
  const me = await api("/api/me");
  if (me.admin) { data = await api("/api/data"); return show(); }
  const u = h("input", { placeholder: "Username", autocomplete: "username" }), p = h("input", { type: "password", placeholder: "Password", autocomplete: "current-password" }), err = h("p", { class: "note bad" });
  const go = async e => { e.preventDefault(); try { await post("/api/login", { username: u.value, password: p.value }); start(); } catch (x) { err.textContent = x.message; } };
  app.innerHTML = ""; app.append(h("form", { class: "card login", onsubmit: go }, h("h1", {}, "Admin Login"), u, p, h("button", { class: "btn", type: "submit" }, "Log in"), err, h("a", { href: "/" }, "\u2190 Back to website")));
}
start();
