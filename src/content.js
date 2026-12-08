// =============================================================================
// EVERYTHING A VISITOR READS LIVES IN THIS FILE.
// Edit here; the game world, the panels and the "Quick view" all read from it.
//
// Filled from Anurag_Resume-2.pdf (13 Nov 2026). Client names from the résumé
// are deliberately NOT used on the site: the work is described without naming
// the client. Only name a client here if you have confirmed you may.
// Any string starting with "TODO" is drawn with a dashed outline on the page.
// =============================================================================

export const profile = {
  name: "Anurag Mishra",
  title: "Software Engineer",
  years: "2+ years",
  location: "Mumbai, India",
  photo: "/profile.webp",
  resume: "/resume.pdf",
  resumeName: "Anurag_Mishra_Resume.pdf",
  bio: [
    "Software engineer with 2+ years of hands-on experience building and maintaining scalable web applications in production.",
    "I work across the stack (React, Next.js, Node.js), and I like owning a feature from requirements and estimates through QA, UAT and release.",
    "Lately I have been building AI-assisted development workflows that make the whole team faster.",
  ],
};

// Most recent first. Each entry becomes a floor of the Career Tower.
export const experience = [
  {
    role: "Software Engineer",
    company: "Vernost Tech Ventures",
    period: "Sep 2024 – Present",
    points: [
      "Owned two modules of an international travel-booking platform end to end: requirement analysis, effort estimation, development, QA and UAT.",
      "Coordinated with third-party teams, QA, BAs and suppliers on integrations, dependencies and client-specific requirements.",
      "Built travel-booking features for a banking travel-rewards platform; fixed Solr caching issues, complex booking queries and search-result discrepancies.",
      "Shipped VAPT security fixes and nonce-based protection for style tags; implemented webhooks for real-time booking-status updates.",
      "Ran production deployments over SSH/SFTP, release validation and stakeholder sign-offs.",
      "Built an internal AI development framework: AI tools wired into Figma-based frontend workflows (about 50% less effort on new features), a configuration-driven feature architecture, and shared AI-coding guidelines for the team.",
    ],
    stack: ["React.js", "Next.js", "Node.js", "Express", "Solr", "Redis", "Webhooks", "AWS S3"],
  },
];

export const education = [
  { school: "Bhavans College, Andheri (W)", degree: "B.Sc. Information Technology", detail: "CGPA 7.95" },
];

export const awards = [
  { name: "Special Recognition Award", detail: "For outstanding performance, ownership and contribution to successful project delivery." },
  { name: "1st Place, Code-n-Clue (TeachMania)", detail: "Coding competition at Bhavans College." },
];

// Each entry is a machine in the Project Lab.
export const projects = [
  {
    name: "Apply Assistant",
    blurb:
      "A published Chrome extension that scans job listings and company pages, writes personalised AI cold emails and sends them through Gmail.",
    tags: ["JavaScript", "Chrome Extensions API", "Grok API", "Google OAuth", "Gmail"],
    live: "https://chromewebstore.google.com/detail/apply-assistant/oenkpmijhkogdgaafeilhpdjbeaidpap",
    liveLabel: "Chrome Web Store",
    repo: "",
  },
  {
    name: "Dev Town (this site)",
    blurb: "This portfolio: a pixel-art game with all art drawn in code. About 11 KB of JavaScript, playable in about half a second on a slow phone.",
    tags: ["Canvas", "Vanilla JS", "Playwright"],
    live: "",
    repo: "",
  },
  {
    name: "Star Mercs",
    blurb: "A Star Wars themed eCommerce storefront built in React with Firebase.",
    tags: ["React", "Firebase", "Tailwind"],
    live: "https://react-ecommerce-5bb4e.web.app/",
    repo: "https://github.com/AnuragM042/E-commerce",
  },
  {
    name: "Movie-Dex",
    blurb: "A movie search app backed by a public movie database API.",
    tags: ["JavaScript", "API"],
    live: "https://movie-dex-anurag.netlify.app",
    repo: "https://github.com/AnuragM042/js-proects/tree/master/Moviesearch",
  },
];

// The Skill Dojo.
export const skills = [
  { group: "Frontend", items: ["React.js", "Next.js", "JavaScript", "HTML", "CSS", "EJS"] },
  { group: "Backend", items: ["Node.js", "Express", "REST APIs", "Webhooks", "Redis", "Solr"] },
  { group: "Delivery & ops", items: ["Git", "Shell scripting", "SSH/SFTP", "Cron jobs", "AWS S3", "Kibana"] },
  { group: "AI-assisted development", items: ["Figma-to-code workflows", "Team AI-coding guidelines", "LLM APIs"] },
];

export const contact = {
  email: "anurazzz.mishra098@gmail.com",
  linkedin: "https://www.linkedin.com/in/anurag-mishra-563606299",
  github: "https://github.com/AnuragM042",
  // wa.me needs the country code with no "+". 91 assumed from the Mumbai
  // address on the résumé. Set to "" to hide the WhatsApp link.
  whatsapp: "919136254277",
};

// The little story the town tells. Keep these short.
export const lines = {
  welcome: [
    `Welcome to Dev Town! I'm ${profile.name}'s guide.`,
    "Walk with the arrow keys or WASD. On a phone, use the pad or tap where you want to go.",
    "Walk into a door to go inside. Press Space or A next to people, signs and critters to talk.",
    "In a hurry? The Quick view button at the top shows everything on one page.",
  ],
  pastSelf: [
    "Hey! I'm Anurag from 2024.",
    "Back then I was a fresher with six months of side projects and a portfolio with a spinning trainer.",
    "I hear future me now ships production releases and even won a Special Recognition Award. Go see the Career Tower!",
  ],
  labScientist: [
    "The Project Lab is just north of here.",
    "The newest machine inside writes cold emails by itself. Published on the Chrome Web Store, no less.",
  ],
};
