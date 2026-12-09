// Renders the whole portfolio as plain HTML at BUILD time (see vite.config.js).
// It goes straight into index.html, so search engines, link-preview bots,
// screen readers and people without JavaScript all get the real content,
// not just an empty <canvas>. Pure strings, no DOM: runs in Node.

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const link = (href, text) =>
  `<a href="${esc(href)}"${/^https?:/.test(href) ? ' rel="noopener noreferrer"' : ""}>${esc(text)}</a>`;

export function description(c) {
  const p = c.profile;
  const stack = c.skills.flatMap((g) => g.items).slice(0, 3).join(", ");
  return `${p.name}: ${p.title} in ${p.location} with ${p.years} experience (${stack}). ` +
    "Explore Dev Town, a pixel-art game portfolio where every building is a page, or read it all in Quick view.";
}

// <head> tags: description, canonical, Open Graph / Twitter cards, structured data.
export function renderHead(c) {
  const p = c.profile;
  const title = `${p.name} · ${p.title}`;
  const desc = description(c);
  const img = `${p.site}og.png`;
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: p.name,
    jobTitle: p.title,
    url: p.site,
    image: `${p.site}${p.photo}`,
    email: `mailto:${c.contact.email}`,
    address: { "@type": "PostalAddress", addressLocality: p.location.split(",")[0].trim() },
    worksFor: c.experience[0] && { "@type": "Organization", name: c.experience[0].company },
    alumniOf: c.education[0] && { "@type": "CollegeOrUniversity", name: c.education[0].school },
    knowsAbout: c.skills.flatMap((g) => g.items),
    sameAs: [c.contact.linkedin, c.contact.github].filter(Boolean),
  };
  return [
    `<title>${esc(title)} · Dev Town</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(p.site)}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:site_name" content="Dev Town" />`,
    `<meta property="og:url" content="${esc(p.site)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(`${p.name}, ${p.title}: a pixel-art town where each building is a section of the portfolio`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");
}

// <body> content: the full portfolio as a normal document.
export function renderBody(c) {
  const p = c.profile;
  const tags = (list) => list.map((t) => `<li>${esc(t)}</li>`).join("");
  return `
    <header>
      <h1>${esc(p.name)}</h1>
      <p>${esc(p.title)} · ${esc(p.years)} · ${esc(p.location)}</p>
      <p>${link(p.resume, "Download résumé (PDF)")} · ${link(`mailto:${c.contact.email}`, "Email")} · ${link(c.contact.linkedin, "LinkedIn")} · ${link(c.contact.github, "GitHub")}</p>
    </header>
    <section aria-labelledby="s-about"><h2 id="s-about">About</h2>${p.bio.map((b) => `<p>${esc(b)}</p>`).join("")}</section>
    <section aria-labelledby="s-exp"><h2 id="s-exp">Experience</h2>${c.experience.map((j) => `
      <article><h3>${esc(j.role)} · ${esc(j.company)}</h3><p>${esc(j.period)}</p>
      <ul>${j.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <p>Stack:</p><ul>${tags(j.stack)}</ul></article>`).join("")}
      <h3>Awards</h3><ul>${c.awards.map((a) => `<li><strong>${esc(a.name)}</strong>: ${esc(a.detail)}</li>`).join("")}</ul>
      <h3>Education</h3><ul>${c.education.map((e) => `<li>${esc(e.degree)}, ${esc(e.school)}${e.detail ? ` (${esc(e.detail)})` : ""}</li>`).join("")}</ul>
    </section>
    <section aria-labelledby="s-proj"><h2 id="s-proj">Projects</h2>${c.projects.map((x) => `
      <article><h3>${esc(x.name)}</h3><p>${esc(x.blurb)}</p><ul>${tags(x.tags)}</ul>
      ${[x.live && link(x.live, x.liveLabel || "Live demo"), x.repo && link(x.repo, "Code")].filter(Boolean).join(" · ")}</article>`).join("")}
    </section>
    <section aria-labelledby="s-skills"><h2 id="s-skills">Skills</h2>${c.skills.map((g) => `<h3>${esc(g.group)}</h3><ul>${tags(g.items)}</ul>`).join("")}</section>
    <section aria-labelledby="s-contact"><h2 id="s-contact">Contact</h2>
      <ul><li>${link(`mailto:${c.contact.email}`, c.contact.email)}</li><li>${link(c.contact.linkedin, "LinkedIn")}</li><li>${link(c.contact.github, "GitHub")}</li></ul>
    </section>`;
}
