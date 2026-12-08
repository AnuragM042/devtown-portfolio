import { profile, experience, education, awards, projects, skills, contact } from "./content.js";

// Small DOM helper: text is always set via textContent, never innerHTML, so
// content.js can contain any characters safely.
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const isTodo = (s) => typeof s === "string" && s.trim().startsWith("TODO");
const t = (tag, text, attrs = {}) =>
  h(tag, { ...attrs, class: [attrs.class, isTodo(text) && "todo"].filter(Boolean).join(" ") || null }, text);

const ext = (href, label, cls = "btn") =>
  h("a", { href, target: "_blank", rel: "noopener noreferrer", class: cls }, label);

const whatsappOk = /^\d{11,15}$/.test(contact.whatsapp || "");

// ------------------------------------------------------------- sections ---

function aboutSection() {
  return h("section", { class: "sec", id: "sec-about", "aria-labelledby": "h-about" },
    h("div", { class: "about-head" },
      h("img", { src: profile.photo, alt: `Portrait of ${profile.name}`, width: 96, height: 96, loading: "lazy", decoding: "async", class: "avatar" }),
      h("div", {},
        h("h2", { id: "h-about" }, profile.name),
        h("p", { class: "muted" }, `${profile.title} · ${profile.years}`),
        t("p", profile.location, { class: "muted small" }),
      ),
    ),
    profile.bio.map((p) => t("p", p)),
    h("div", { class: "row" },
      h("a", { href: profile.resume, download: profile.resumeName || "", class: "btn primary" }, "Download résumé"),
      h("button", { type: "button", class: "btn", "data-goto": "contact" }, "Contact me"),
    ),
  );
}

function experienceSection({ resumeButton = true } = {}) {
  return h("section", { class: "sec", id: "sec-experience", "aria-labelledby": "h-exp" },
    h("h2", { id: "h-exp" }, "Experience"),
    h("ol", { class: "timeline" },
      experience.map((job) =>
        h("li", {},
          h("div", { class: "job-head" },
            h("h3", {}, t("span", job.role), " · ", t("span", job.company)),
            t("span", job.period, { class: "muted small" }),
          ),
          h("ul", {}, job.points.map((p) => t("li", p))),
          h("div", { class: "tags" }, job.stack.map((s) => t("span", s, { class: "tag" }))),
        ),
      ),
    ),
    awards.length && h("h3", { class: "sub" }, "Awards"),
    awards.length && h("ul", { class: "plain" }, awards.map((a) => h("li", {}, h("strong", {}, a.name), " · ", a.detail))),
    education.length && h("h3", { class: "sub" }, "Education"),
    education.length && h("ul", { class: "plain" }, education.map((e) => h("li", {}, h("strong", {}, e.degree), " · ", e.school, e.detail ? ` · ${e.detail}` : ""))),
    // In Quick view the About section above already has the button.
    resumeButton && h("div", { class: "row" }, h("a", { href: profile.resume, download: profile.resumeName || "", class: "btn primary" }, "Download résumé (PDF)")),
  );
}

function projectsSection() {
  return h("section", { class: "sec", id: "sec-projects", "aria-labelledby": "h-proj" },
    h("h2", { id: "h-proj" }, "Projects"),
    h("div", { class: "cards" },
      projects.map((p) =>
        h("article", { class: "card" },
          t("h3", p.name),
          t("p", p.blurb),
          h("div", { class: "tags" }, p.tags.map((s) => t("span", s, { class: "tag" }))),
          (p.live || p.repo) && h("div", { class: "row" },
            p.live && ext(p.live, p.liveLabel || "Live demo", "btn primary"),
            p.repo && ext(p.repo, "Code"),
          ),
        ),
      ),
    ),
  );
}

function skillsSection() {
  return h("section", { class: "sec", id: "sec-skills", "aria-labelledby": "h-skills" },
    h("h2", { id: "h-skills" }, "Skills"),
    skills.map((g) =>
      h("div", { class: "skill-group" },
        h("h3", {}, g.group),
        h("div", { class: "tags" }, g.items.map((s) => t("span", s, { class: "tag big" }))),
      ),
    ),
  );
}

function contactSection() {
  const copy = h("button", { type: "button", class: "btn" }, "Copy email");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      copy.textContent = "Copied ✓";
    } catch {
      copy.textContent = contact.email;
    }
    setTimeout(() => (copy.textContent = "Copy email"), 2000);
  });
  return h("section", { class: "sec", id: "sec-contact", "aria-labelledby": "h-contact" },
    h("h2", { id: "h-contact" }, "Contact"),
    h("p", {}, "Open to frontend roles and interesting problems. The fastest way to reach me is email."),
    h("ul", { class: "links" },
      h("li", {}, h("a", { href: `mailto:${contact.email}`, class: "btn primary" }, "Email"), " ", copy),
      contact.linkedin && h("li", {}, ext(contact.linkedin, "LinkedIn")),
      contact.github && h("li", {}, ext(contact.github, "GitHub")),
      whatsappOk && h("li", {}, ext(`https://wa.me/${contact.whatsapp}`, "WhatsApp")),
    ),
  );
}

export const SECTIONS = {
  about: { title: "Home · About me", build: aboutSection },
  experience: { title: "Career Tower · Experience", build: experienceSection },
  projects: { title: "Project Lab", build: projectsSection },
  skills: { title: "Skill Dojo", build: skillsSection },
  contact: { title: "Post Office · Contact", build: contactSection },
  all: {
    title: "Quick view",
    build: () => [aboutSection(), experienceSection({ resumeButton: false }), projectsSection(), skillsSection(), contactSection()],
  },
};

// --------------------------------------------------------------- panel ----

const panel = document.getElementById("panel");
const panelTitle = document.getElementById("panel-title");
const panelBody = document.getElementById("panel-body");
let onPanelClose = null;

export function openPanel(id, onClose) {
  const s = SECTIONS[id];
  if (!s) return;
  panelTitle.textContent = s.title;
  panelBody.replaceChildren(...[s.build()].flat());
  panel.dataset.section = id;
  onPanelClose = onClose || null;
  if (!panel.open) panel.showModal();
  panelBody.scrollTop = 0;
  panel.querySelector(".panel-close").focus();
}

export const panelOpen = () => panel.open;

panel.addEventListener("close", () => {
  const cb = onPanelClose;
  onPanelClose = null;
  cb?.();
});
panel.querySelector(".panel-close").addEventListener("click", () => panel.close());
// click on the backdrop (the dialog element itself, outside its content box)
panel.addEventListener("click", (e) => {
  if (e.target === panel) panel.close();
  const go = e.target.closest("[data-goto]");
  if (go) openPanel(go.dataset.goto, onPanelClose);
});

// --------------------------------------------------------- dialog box -----

const box = document.getElementById("talk");
const boxName = document.getElementById("talk-name");
const boxText = document.getElementById("talk-text");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let talk = null; // { pages, i, typing, timer, done }

export const talking = () => !!talk;

export function say(name, pages, done) {
  talk = { pages, i: 0, done };
  box.hidden = false;
  document.body.classList.add("talking");
  boxName.textContent = name || "";
  boxName.hidden = !name;
  showPage();
}

function showPage() {
  clearInterval(talk.timer);
  const text = talk.pages[talk.i];
  boxText.classList.toggle("todo", isTodo(text));
  if (reduced) {
    boxText.textContent = text;
    talk.typing = false;
    return;
  }
  let n = 0;
  talk.typing = true;
  boxText.textContent = "";
  talk.timer = setInterval(() => {
    n += 2;
    boxText.textContent = text.slice(0, n);
    if (n >= text.length) {
      clearInterval(talk.timer);
      talk.typing = false;
    }
  }, 22);
}

export function advance() {
  if (!talk) return;
  if (talk.typing) {
    clearInterval(talk.timer);
    boxText.textContent = talk.pages[talk.i];
    talk.typing = false;
    return;
  }
  talk.i++;
  if (talk.i < talk.pages.length) return showPage();
  const done = talk.done;
  talk = null;
  box.hidden = true;
  document.body.classList.remove("talking");
  done?.();
}

box.addEventListener("click", advance);

// ------------------------------------------------------------- toast ------

const toast = document.getElementById("toast");
let toastTimer;
export function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

// --------------------------------------------------------------- map ------

const mapDlg = document.getElementById("map");
export function openMap(places, onPick) {
  const list = mapDlg.querySelector("ul");
  list.replaceChildren(
    ...places.map((p) =>
      h("li", {},
        h("button", { type: "button", class: "place", onclick: () => { mapDlg.close(); onPick(p); } },
          h("strong", {}, p.name), h("span", { class: "muted small" }, p.sub),
        ),
      ),
    ),
  );
  mapDlg.showModal();
}
export const mapOpen = () => mapDlg.open;
mapDlg.addEventListener("click", (e) => { if (e.target === mapDlg) mapDlg.close(); });
mapDlg.querySelector(".panel-close").addEventListener("click", () => mapDlg.close());
