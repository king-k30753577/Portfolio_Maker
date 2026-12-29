/**
 * Portfolio Maker — Production-ready application logic
 * Vanilla JavaScript; no dependencies.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "portfolio-maker-v2";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  let skillTags = [];
  let projectEntries = [];
  let experienceEntries = [];
  let educationEntries = [];
  let photoBase64 = null;
  let nextId = 1;

  const form = $("#portfolioForm");
  const skillInput = $("#skillInput");
  const skillsContainer = $("#skillsContainer");
  const projectsContainer = $("#projectsContainer");
  const experienceContainer = $("#experienceContainer");
  const educationContainer = $("#educationContainer");
  const customColor = $("#customColor");
  const colorHex = $(".color-hex");

  const presets = [
    ["Electric Cyan", "#0284C7"], ["Abyssal Aqua", "#06B6D4"],
    ["Royal Cobalt", "#2563EB"], ["Deep Lagoon", "#0D9488"],
    ["Terracotta Stone", "#C2410C"], ["Warm Amber", "#D97706"],
    ["Emerald Slate", "#059669"], ["Indigo Ink", "#4F46E5"]
  ];

  const themeTokens = {
    light: { body:"#FAFAFA", card:"#FFFFFF", tint:"#F4F4F5", primary:"#18181B", secondary:"#52525B", border:"#E4E4E7", shadow:"0 4px 20px -2px rgba(24,24,27,.05)" },
    dark:  { body:"#09090B", card:"#121215", tint:"#1C1C21", primary:"#F4F4F5", secondary:"#A1A1AA", border:"#27272A", shadow:"0 8px 28px rgba(0,0,0,.24)" },
    ocean: { body:"#06101C", card:"#0D1E32", tint:"#132B47", primary:"#F0F8FF", secondary:"#94B4C9", border:"#1B3B5C", shadow:"0 8px 28px rgba(0,0,0,.25)" },
    warm:  { body:"#F5F4F0", card:"#ECEAE4", tint:"#E2DFD7", primary:"#1C1917", secondary:"#57534E", border:"#D6D3CB", shadow:"0 4px 20px -2px rgba(28,25,23,.07)" }
  };

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }
  const escapeAttr = escapeHtml;

  function safeUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw);
      return ["http:", "https:", "mailto:"].includes(parsed.protocol) ? parsed.href : "";
    } catch { return ""; }
  }

  function hexToRgb(hex) {
    const value = String(hex || "").replace("#", "");
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return {r:79,g:70,b:229};
    const full = value.length === 3 ? value.split("").map(c => c + c).join("") : value;
    return { r:parseInt(full.slice(0,2),16), g:parseInt(full.slice(2,4),16), b:parseInt(full.slice(4,6),16) };
  }

  /** Returns the higher-contrast black/white text color for a given hex color. */
  function getContrastTextColor(hex) {
    const {r,g,b} = hexToRgb(hex);
    const channel = v => {
      const s = v / 255;
      return s <= .04045 ? s / 12.92 : Math.pow((s + .055) / 1.055, 2.4);
    };
    const luminance = .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
    const whiteContrast = 1.05 / (luminance + .05);
    const darkContrast = (luminance + .05) / .05;
    return whiteContrast >= darkContrast ? "#FFFFFF" : "#09090B";
  }

  function adjustColor(hex, amount) {
    const {r,g,b} = hexToRgb(hex);
    return "#" + [r,g,b].map(v => Math.max(0,Math.min(255,v+amount)).toString(16).padStart(2,"0")).join("");
  }
  function hexToAlpha(hex, alpha) {
    const {r,g,b} = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function currentTheme() { return $('input[name="theme"]:checked')?.value || "light"; }

  function collectFormData() {
    const val = id => $(`#${id}`)?.value.trim() || "";
    return {
      fullName:val("fullName"), headline:val("headline"), bio:val("bio"),
      location:val("location"), email:val("email"), photo:photoBase64,
      github:val("githubLink"), linkedin:val("linkedinLink"), twitter:val("twitterLink"), website:val("websiteLink"),
      skills:skillTags.map(s => s.name),
      projects:projectEntries.map(e => ({title:e.role,client:e.org,timeline:e.period,tech:e.tech||"",live:e.live||"",repo:e.repo||"",description:e.summary})),
      experiences:experienceEntries.map(e => ({role:e.role,company:e.org,period:e.period,description:e.summary})),
      education:educationEntries.map(e => ({degree:e.role,institution:e.org,period:e.period,details:e.summary})),
      theme:currentTheme(), accentColor:customColor.value
    };
  }

  function updateSaveStatus(message = "✓ Saved locally") {
    const status = $("#saveStatus");
    if (status) status.textContent = message;
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        fields:Object.fromEntries($$("[data-save]").filter(el => el.type !== "radio").map(el => [el.id, el.value])),
        theme:currentTheme(), accentColor:customColor.value, skillTags, projectEntries,
        experienceEntries, educationEntries, photoBase64
      }));
      updateSaveStatus("✓ Saved locally");
    } catch (error) {
      updateSaveStatus("Unable to save locally");
      console.warn("Portfolio autosave failed:", error);
    }
  }

  function restoreState() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
    catch { saved = null; }
    if (!saved) return;
    Object.entries(saved.fields || {}).forEach(([id,value]) => { const el = $(`#${CSS.escape(id)}`); if (el) el.value = value; });
    if (saved.theme && $(`input[name="theme"][value="${CSS.escape(saved.theme)}"]`)) {
      $(`input[name="theme"][value="${CSS.escape(saved.theme)}"]`).checked = true;
    }
    if (saved.accentColor && /^#[0-9a-f]{6}$/i.test(saved.accentColor)) customColor.value = saved.accentColor;
    skillTags = Array.isArray(saved.skillTags) ? saved.skillTags : [];
    projectEntries = Array.isArray(saved.projectEntries) ? saved.projectEntries : [];
    experienceEntries = Array.isArray(saved.experienceEntries) ? saved.experienceEntries : [];
    educationEntries = Array.isArray(saved.educationEntries) ? saved.educationEntries : [];
    photoBase64 = saved.photoBase64 || null;
    nextId = Math.max(1, ...skillTags.map(s => Number(s.id)||0)) + 1;
    syncPhotoPreview();
    renderAll();
  }

  function syncPhotoPreview() {
    const preview = $("#photoPreview"), placeholder = $("#photoPlaceholder"), remove = $("#removePhotoBtn");
    if (!preview || !placeholder || !remove) return;
    if (photoBase64) { preview.src = photoBase64; preview.style.display = "block"; placeholder.style.display = "none"; remove.style.display = "flex"; }
    else { preview.removeAttribute("src"); preview.style.display = "none"; placeholder.style.display = "flex"; remove.style.display = "none"; }
  }

  function flashDuplicateSkill() {
    skillInput.classList.remove("duplicate-shake");
    void skillInput.offsetWidth;
    skillInput.classList.add("duplicate-shake");
    skillInput.setAttribute("aria-invalid", "true");
    window.setTimeout(() => {
      skillInput.classList.remove("duplicate-shake");
      skillInput.removeAttribute("aria-invalid");
    }, 650);
  }

  function renderSkills() {
    skillsContainer.innerHTML = skillTags.map(tag =>
      `<span class="skill-tag">${escapeHtml(tag.name)}<button type="button" data-skill-id="${tag.id}" aria-label="Remove ${escapeAttr(tag.name)}">&times;</button></span>`
    ).join("");
  }

  function addSkillTag() {
    const name = skillInput.value.trim();
    if (!name) return;
    if (skillTags.some(s => s.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      flashDuplicateSkill(); return;
    }
    skillTags.push({id:nextId++,name});
    skillInput.value = "";
    renderSkills(); persistState();
  }

  const entryConfigs = {
    project:{label:"Project",type:"project",prefix:"project",labels:{role:"Project Title",org:"Client / Org",period:"Timeline",tech:"Tech Stack",live:"Live Link",repo:"Repo Link",summary:"Description"},placeholders:{role:"e.g. E-Commerce Storefront",org:"e.g. Personal Project",period:"e.g. Mar 2024",tech:"e.g. React, Node.js",live:"https://project-demo.com",repo:"https://github.com/user/project",summary:"What was built and why..."},fields:["role","org","period","tech","live","repo","summary"]},
    experience:{label:"Experience",type:"experience",prefix:"exp",labels:{role:"Role / Title",org:"Company",period:"Period",summary:"Description"},placeholders:{role:"e.g. Frontend Developer",org:"e.g. Acme Corp",period:"e.g. Jun 2021 – Present",summary:"Your responsibilities and achievements..."},fields:["role","org","period","summary"]},
    education:{label:"Education",type:"education",prefix:"edu",labels:{role:"Degree / Certificate",org:"Institution",period:"Period",summary:"Relevant Details"},placeholders:{role:"e.g. B.S. Computer Science",org:"e.g. University",period:"e.g. 2018 – 2022",summary:"Honors, thesis, relevant coursework..."},fields:["role","org","period","summary"]}
  };
  const entryState = {project:()=>projectEntries,experience:()=>experienceEntries,education:()=>educationEntries};
  const entryContainer = {project:projectsContainer,experience:experienceContainer,education:educationContainer};

  function renderEntries(type) {
    const arr = entryState[type](), config = entryConfigs[type], container = entryContainer[type];
    container.innerHTML = arr.map((entry,index) => `
      <article class="entry-card" data-entry-type="${type}" data-entry-index="${index}">
        <div class="entry-header"><span class="entry-number">${config.label} #${index+1}</span>
          <button type="button" class="btn-remove-entry" data-index="${index}" aria-label="Remove ${config.label} ${index+1}">✕ Remove</button>
        </div>
        ${config.fields.reduce((html,key,index) => {
          if (key === "summary") return html + `<div class="field-group full-width"><label>${config.labels[key]}</label><textarea rows="3" data-field="${key}" placeholder="${config.placeholders[key]}">${escapeHtml(entry[key]||"")}</textarea></div>`;
          const isUrl = key === "live" || key === "repo";
          return html + `<div class="field-group"><label>${config.labels[key]}</label><input type="${isUrl?"url":"text"}" data-field="${key}" placeholder="${config.placeholders[key]}" value="${escapeAttr(entry[key]||"")}" /></div>`;
        }, '<div class="form-row entry-fields">') + '</div>'}
      </article>`).join("");
    const empty = $(`#${type === "project" ? "projects" : type === "experience" ? "experience" : "education"}EmptyState`);
    if (empty) empty.hidden = arr.length > 0;
  }

  function renderAll() {
    renderSkills(); renderEntries("project"); renderEntries("experience"); renderEntries("education");
    colorHex.textContent = customColor.value.toUpperCase();
    $$(".color-swatch").forEach(s => s.classList.toggle("active", s.dataset.color.toLowerCase() === customColor.value.toLowerCase()));
  }

  // Delegated input handlers keep state synchronized on every keystroke.
  Object.entries(entryContainer).forEach(([type,container]) => {
    container.addEventListener("input", event => {
      const field = event.target.closest("[data-field]");
      const card = event.target.closest(".entry-card");
      if (!field || !card) return;
      const index = Number(card.dataset.entryIndex);
      const entries = entryState[type]();
      if (entries[index]) entries[index][field.dataset.field] = field.value;
      persistState();
    });
    container.addEventListener("click", event => {
      const button = event.target.closest(".btn-remove-entry");
      if (!button) return;
      const index = Number(button.dataset.index);
      entryState[type]().splice(index,1);
      renderEntries(type); persistState();
    });
  });

  $("#addProjectBtn").addEventListener("click", () => { projectEntries.push({role:"",org:"",period:"",tech:"",live:"",repo:"",summary:""}); renderEntries("project"); persistState(); });
  $("#addExperienceBtn").addEventListener("click", () => { experienceEntries.push({role:"",org:"",period:"",summary:""}); renderEntries("experience"); persistState(); });
  $("#addEducationBtn").addEventListener("click", () => { educationEntries.push({role:"",org:"",period:"",summary:""}); renderEntries("education"); persistState(); });

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith("image/")) return alert("Please choose a valid image file.");
    if (file.size > 2 * 1024 * 1024) return alert("Photo must be under 2 MB.");
    const reader = new FileReader();
    reader.onload = () => { photoBase64 = reader.result; syncPhotoPreview(); persistState(); };
    reader.onerror = () => alert("The photo could not be read. Please try another image.");
    reader.readAsDataURL(file);
  }

  const photoDropArea = $("#photoDropArea"), photoUpload = $("#photoUpload");
  photoDropArea.addEventListener("click", e => { if (!e.target.closest("#removePhotoBtn")) photoUpload.click(); });
  photoDropArea.addEventListener("dragover", e => { e.preventDefault(); photoDropArea.classList.add("dragover"); });
  photoDropArea.addEventListener("dragleave", () => photoDropArea.classList.remove("dragover"));
  photoDropArea.addEventListener("drop", e => { e.preventDefault(); photoDropArea.classList.remove("dragover"); handlePhotoFile(e.dataTransfer.files[0]); });
  photoUpload.addEventListener("change", e => { if (e.target.files[0]) handlePhotoFile(e.target.files[0]); });
  $("#removePhotoBtn").addEventListener("click", e => { e.stopPropagation(); photoBase64 = null; photoUpload.value = ""; syncPhotoPreview(); persistState(); });

  $("#addSkillBtn").addEventListener("click", addSkillTag);
  skillInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addSkillTag(); } });
  skillsContainer.addEventListener("click", e => {
    const button = e.target.closest("[data-skill-id]");
    if (!button) return;
    skillTags = skillTags.filter(tag => tag.id !== Number(button.dataset.skillId));
    renderSkills(); persistState();
  });

  form.addEventListener("input", event => {
    if (event.target.matches("[data-save]") || event.target.matches("#skillInput")) persistState();
  });
  form.addEventListener("change", event => {
    if (event.target.matches('input[name="theme"]')) persistState();
  });

  customColor.addEventListener("input", () => {
    colorHex.textContent = customColor.value.toUpperCase();
    $$(".color-swatch").forEach(s => s.classList.remove("active"));
    persistState();
  });
  $$(".color-swatch").forEach(swatch => swatch.addEventListener("click", () => {
    customColor.value = swatch.dataset.color;
    colorHex.textContent = customColor.value.toUpperCase();
    $$(".color-swatch").forEach(s => s.classList.toggle("active", s === swatch));
    persistState();
  }));

  function getSocialIcon(name) {
    const paths = {
      github:'<path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03A9.58 9.58 0 0 1 12 6.84c.85 0 1.71.11 2.5.34 1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/>',
      linkedin:'<path d="M5 3.5A2.5 2.5 0 1 0 5 8.5a2.5 2.5 0 0 0 0-5ZM3 10h4v11H3zm6 0h3.8v1.5h.1c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.4 4.4 5.5V21h-4v-5.2c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/>',
      twitter:'<path d="M18.9 2.5h3.3l-7.2 8.3 8.5 11.2h-6.7l-5.2-6.8-6 6.8H2.3l7.7-8.8-8.2-10.7h6.9l4.7 6.2z"/>',
      globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>'
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
  }

  function generatePortfolioHTML(data) {
    const theme = themeTokens[data.theme] || themeTokens.light;
    const accent = /^#[0-9a-f]{6}$/i.test(data.accentColor) ? data.accentColor : "#4F46E5";
    const accentText = getContrastTextColor(accent);
    const initials = (data.fullName || "Your Name").trim().split(/\s+/).slice(0,2).map(w => w[0] || "").join("").toUpperCase() || "YN";
    const social = [["github",data.github,"GitHub"],["linkedin",data.linkedin,"LinkedIn"],["twitter",data.twitter,"X / Twitter"],["globe",data.website,"Website"]]
      .filter(item => safeUrl(item[1])).map(([icon,url,label]) => `<a class="social-pill" href="${escapeAttr(safeUrl(url))}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}">${getSocialIcon(icon)}</a>`).join("");
    const sectionLinks = [
      ["skills",data.skills?.length,"Skills"],["projects",data.projects?.length,"Projects"],
      ["experience",data.experiences?.length,"Experience"],["education",data.education?.length,"Education"]
    ].filter(item => item[1]).map(([id,,label]) => `<a href="#${id}">${label}</a>`).join("");

    const skills = (data.skills || []).map(s => `<span class="skill-pill">${escapeHtml(s)}</span>`).join("");
    const projects = (data.projects || []).map(p => `<article class="project-card">
      <h3>${escapeHtml(p.title || "Untitled Project")}</h3>${p.client?`<p class="project-client">${escapeHtml(p.client)}</p>`:""}
      ${p.description?`<p class="project-desc">${escapeHtml(p.description)}</p>`:""}
      ${p.timeline?`<p class="project-timeline">${escapeHtml(p.timeline)}</p>`:""}
      ${p.tech?`<div class="project-tech">${p.tech.split(/[,;]/).map(t=>t.trim()).filter(Boolean).map(t=>`<code>${escapeHtml(t)}</code>`).join("")}</div>`:""}
      ${(safeUrl(p.live)||safeUrl(p.repo))?`<div class="project-links">${safeUrl(p.live)?`<a href="${escapeAttr(safeUrl(p.live))}" target="_blank" rel="noopener">↗ Live Demo</a>`:""}${safeUrl(p.repo)?`<a href="${escapeAttr(safeUrl(p.repo))}" target="_blank" rel="noopener">⌘ Source Code</a>`:""}</div>`:""}
    </article>`).join("");
    const timeline = (items, key, orgKey, detailKey) => items.map(item => `<article class="timeline-item">
      <div class="timeline-content"><h3>${escapeHtml(item[key] || "—")}</h3>${item[orgKey]?`<h4>${escapeHtml(item[orgKey])}</h4>`:""}
      ${item.period?`<span class="timeline-period">${escapeHtml(item.period)}</span>`:""}
      ${item[detailKey]?`<p>${escapeHtml(item[detailKey])}</p>`:""}</div></article>`).join("");

    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(data.fullName || "Portfolio")} — Portfolio</title>
<style>
:root{--accent:${accent};--accent-ink:${accentText};--accent-soft:${hexToAlpha(accent,.13)};--bg-body:${theme.body};--bg-card:${theme.card};--bg-tint:${theme.tint};--text-primary:${theme.primary};--text-secondary:${theme.secondary};--border-color:${theme.border};--shadow:${theme.shadow};--radius:16px}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:90px}body{margin:0;background:var(--bg-body);color:var(--text-primary);font:16px/1.7 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:var(--accent)}.navbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.85rem max(1.5rem,calc((100% - 1040px)/2));background:color-mix(in srgb,var(--bg-body) 82%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--border-color)}
.brand{font-weight:750;text-decoration:none;color:var(--text-primary);white-space:nowrap}.brand-mark{display:inline-grid;place-items:center;width:32px;height:32px;margin-right:.45rem;border-radius:10px;background:var(--accent);color:var(--accent-ink);font-size:.78rem}
.nav-links{display:flex;gap:1.1rem;flex-wrap:wrap}.nav-links a{font-size:.88rem;font-weight:600;text-decoration:none;color:var(--text-secondary)}.nav-links a:hover{color:var(--accent)}
.hero{position:relative;text-align:center;padding:4.2rem 1.5rem 3rem;overflow:hidden}.hero:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 0,var(--accent-soft),transparent 65%);pointer-events:none}.hero>*{position:relative}
.avatar{width:126px;height:126px;object-fit:cover;border-radius:50%;border:4px solid var(--accent);box-shadow:0 0 0 7px var(--accent-soft),var(--shadow);margin:0 auto 1.2rem;display:grid;place-items:center}
.avatar-monogram{background:linear-gradient(145deg,var(--accent),color-mix(in srgb,var(--accent) 55%,var(--bg-card)));color:var(--accent-ink);font-size:2.4rem;font-weight:800;letter-spacing:-.06em}
h1{font-size:clamp(2rem,5vw,3.25rem);line-height:1.12;letter-spacing:-.045em;margin:0 0 .45rem}.headline{font-size:1.2rem;color:var(--accent);font-weight:650;margin:.4rem 0}.location{color:var(--text-secondary);margin:.25rem 0}.bio{max-width:660px;margin:1rem auto 1.2rem;color:var(--text-secondary)}
.hero-actions{display:flex;justify-content:center;align-items:center;gap:.7rem;flex-wrap:wrap;margin-top:1.15rem}.contact-cta{display:inline-flex;align-items:center;justify-content:center;padding:.7rem 1.1rem;border-radius:999px;background:var(--accent);color:var(--accent-ink);font-weight:750;text-decoration:none;box-shadow:0 5px 18px var(--accent-soft);transition:transform .25s cubic-bezier(.16,1,.3,1)}.contact-cta:hover{transform:translateY(-2px)}
.social-links{display:flex;justify-content:center;gap:.55rem;list-style:none;padding:0;margin:0}.social-pill{display:grid;place-items:center;width:42px;height:42px;border:1px solid var(--border-color);border-radius:50%;background:var(--bg-card);color:var(--text-primary);transition:transform .25s cubic-bezier(.16,1,.3,1),background .2s}.social-pill:hover{transform:translateY(-3px);background:var(--bg-tint)}.social-pill svg{width:18px;height:18px;fill:currentColor;stroke:currentColor;stroke-width:1.5}
.content{max-width:1040px;margin:auto;padding:0 1.5rem 4rem}section{margin:0 0 3.3rem;scroll-margin-top:90px}.section-title{display:inline-block;font-size:1.45rem;letter-spacing:-.025em;margin:0 0 1.25rem;padding-bottom:.45rem;border-bottom:2px solid var(--accent)}
.skills-grid{display:flex;flex-wrap:wrap;gap:.6rem}.skill-pill{background:var(--bg-tint);border:1px solid var(--border-color);color:var(--text-primary);padding:.38rem .85rem;border-radius:999px;font-size:.88rem;font-weight:600}
.projects-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:1.15rem}.project-card{position:relative;overflow:hidden;background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius);padding:1.35rem;box-shadow:var(--shadow);transition:transform .32s cubic-bezier(.16,1,.3,1),box-shadow .32s cubic-bezier(.16,1,.3,1),border-color .32s}.project-card:before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,var(--accent),transparent);opacity:0;transition:opacity .3s}.project-card:hover{transform:translateY(-5px);box-shadow:0 14px 34px rgba(0,0,0,.13);border-color:color-mix(in srgb,var(--accent) 45%,var(--border-color))}.project-card:hover:before{opacity:1}.project-card h3{margin:0 0 .15rem;font-size:1.12rem}.project-client{color:var(--accent);font-weight:650;margin:.1rem 0 .5rem}.project-desc,.timeline-content p{color:var(--text-secondary);font-size:.94rem}.project-timeline,.timeline-period{font-size:.82rem;color:var(--text-secondary)}.project-tech{display:flex;flex-wrap:wrap;gap:.4rem;margin:.75rem 0}.project-tech code{font: .8rem ui-monospace,monospace;background:var(--bg-tint);border:1px solid var(--border-color);border-radius:6px;padding:.2rem .45rem;color:var(--text-secondary)}.project-links{display:flex;gap:1rem;flex-wrap:wrap;margin-top:.7rem}.project-links a{text-decoration:none;font-weight:650;font-size:.88rem}
.timeline{position:relative;padding-left:1.8rem}.timeline:before{content:"";position:absolute;left:6px;top:5px;bottom:5px;width:2px;background:var(--border-color)}.timeline-item{position:relative;margin:0 0 1.6rem}.timeline-item:before{content:"";position:absolute;left:-1.8rem;top:.45rem;width:12px;height:12px;border-radius:50%;background:var(--accent);border:3px solid var(--bg-body)}.timeline-content h3{margin:0;font-size:1.05rem}.timeline-content h4{margin:.1rem 0;color:var(--accent);font-size:.94rem}.timeline-period{display:inline-block;background:var(--bg-tint);border-radius:5px;padding:.1rem .5rem;margin:.3rem 0}
.footer{text-align:center;border-top:1px solid var(--border-color);padding:1.5rem;color:var(--text-secondary);font-size:.84rem}
@media(max-width:650px){.navbar{align-items:flex-start;flex-direction:column;padding:.75rem 1rem}.nav-links{gap:.75rem}.hero{padding:3rem 1rem 2.2rem}.content{padding:0 1rem 3rem}.nav-links a{font-size:.82rem}}
@media(hover:none){.project-card:hover{transform:none}}
@media print{ :root{--bg-body:#fff!important;--bg-card:#fff!important;--bg-tint:#f3f4f6!important;--text-primary:#111827!important;--text-secondary:#374151!important;--border-color:#d1d5db!important;--shadow:none!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{background:#fff!important;color:#111827!important;font-size:10.5pt}.navbar{position:static;backdrop-filter:none;background:#fff;border-bottom:1px solid #bbb}.nav-links,.social-links{display:none!important}.hero{padding:1.2rem 0}.content{max-width:none;padding:0}.project-card{break-inside:avoid;box-shadow:none}.project-card:hover{transform:none}.contact-cta{background:#e5e7eb!important;color:#111827!important;border:1px solid #9ca3af}.footer{padding:.8rem}.section-title{border-color:#555}a{color:#111827;text-decoration:none}}
</style></head><body>
<nav class="navbar"><a class="brand" href="#top"><span class="brand-mark">${escapeHtml(initials)}</span>${escapeHtml(data.fullName || "Portfolio")}</a>${sectionLinks?`<div class="nav-links">${sectionLinks}</div>`:""}</nav>
<header class="hero" id="top">
${data.photo?`<img class="avatar" src="${escapeAttr(data.photo)}" alt="${escapeAttr(data.fullName||"Profile photo")}">`:`<div class="avatar avatar-monogram" aria-label="Initials ${escapeAttr(initials)}">${escapeHtml(initials)}</div>`}
<h1>${escapeHtml(data.fullName||"Your Name")}</h1>${data.headline?`<p class="headline">${escapeHtml(data.headline)}</p>`:""}${data.location?`<p class="location">📍 ${escapeHtml(data.location)}</p>`:""}${data.bio?`<p class="bio">${escapeHtml(data.bio)}</p>`:""}
<div class="hero-actions">${data.email?`<a class="contact-cta" href="mailto:${escapeAttr(data.email)}">✉ Get in Touch</a>`:""}${social?`<ul class="social-links">${social}</ul>`:""}</div>
</header><main class="content">
${skills?`<section id="skills"><h2 class="section-title">Skills</h2><div class="skills-grid">${skills}</div></section>`:""}
${projects?`<section id="projects"><h2 class="section-title">Projects</h2><div class="projects-grid">${projects}</div></section>`:""}
${data.experiences?.length?`<section id="experience"><h2 class="section-title">Experience</h2><div class="timeline">${timeline(data.experiences,"role","company","description")}</div></section>`:""}
${data.education?.length?`<section id="education"><h2 class="section-title">Education</h2><div class="timeline">${timeline(data.education,"degree","institution","details")}</div></section>`:""}
</main><footer class="footer">© ${new Date().getFullYear()} ${escapeHtml(data.fullName||"You")} — Built with Portfolio Maker</footer></body></html>`;
  }

  function downloadPortfolio() {
    const data = collectFormData();
    if (!data.fullName) { $("#fullName").focus(); alert("Please enter your full name."); return; }
    const blob = new Blob([generatePortfolioHTML(data)], {type:"text/html;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = data.fullName.replace(/[^a-z0-9\s-]/gi,"").trim().replace(/\s+/g,"-").toLowerCase() || "my";
    anchor.href = url; anchor.download = `${safeName}-portfolio.html`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  form.addEventListener("submit", event => { event.preventDefault(); downloadPortfolio(); });

  function openModal(id) { const modal = $(`#${id}`); modal.classList.add("open"); document.body.style.overflow = "hidden"; }
  function closeModal(id) { $(`#${id}`).classList.remove("open"); document.body.style.overflow = ""; }
  $("#previewBtn").addEventListener("click", () => {
    const data = collectFormData();
    if (!data.fullName) { $("#fullName").focus(); alert("Enter your name to preview the portfolio."); return; }
    $("#previewIframe").srcdoc = generatePortfolioHTML(data);
    openModal("previewModal");
  });
  $("#closePreviewBtn").addEventListener("click", () => closeModal("previewModal"));
  ["previewModal","resetModal"].forEach(id => $(`#${id}`).addEventListener("click", e => { if (e.target.id === id) closeModal(id); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal("previewModal"); closeModal("resetModal"); } });

  $("#exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(collectFormData(),null,2)], {type:"application/json"});
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "portfolio-data.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  });

  $("#importBtn").addEventListener("click", () => $("#importFileInput").click());
  $("#importFileInput").addEventListener("change", async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const fieldMap = {fullName:"fullName",headline:"headline",bio:"bio",location:"location",email:"email",github:"githubLink",linkedin:"linkedinLink",twitter:"twitterLink",website:"websiteLink"};
      Object.entries(fieldMap).forEach(([key,id]) => { if (typeof data[key] === "string") $(`#${id}`).value = data[key]; });
      skillTags = (Array.isArray(data.skills)?data.skills:[]).filter(s=>typeof s==="string").map(name=>({id:nextId++,name}));
      projectEntries = (data.projects||[]).map(p=>({role:p.title||"",org:p.client||"",period:p.timeline||"",tech:p.tech||"",live:p.live||"",repo:p.repo||"",summary:p.description||""}));
      experienceEntries = (data.experiences||[]).map(p=>({role:p.role||"",org:p.company||"",period:p.period||"",summary:p.description||""}));
      educationEntries = (data.education||[]).map(p=>({role:p.degree||"",org:p.institution||"",period:p.period||"",summary:p.details||""}));
      if (data.photo && typeof data.photo === "string" && data.photo.startsWith("data:image/")) photoBase64 = data.photo;
      if (data.theme && $(`input[name="theme"][value="${CSS.escape(data.theme)}"]`)) $(`input[name="theme"][value="${CSS.escape(data.theme)}"]`).checked = true;
      if (/^#[0-9a-f]{6}$/i.test(data.accentColor||"")) customColor.value = data.accentColor;
      syncPhotoPreview(); renderAll(); persistState(); alert("Portfolio data imported successfully.");
    } catch { alert("This JSON file is invalid or not a compatible Portfolio Maker export."); }
    e.target.value = "";
  });

  $("#resetAllBtn").addEventListener("click", () => openModal("resetModal"));
  $("#cancelResetBtn").addEventListener("click", () => closeModal("resetModal"));
  $("#confirmResetBtn").addEventListener("click", () => {
    form.reset(); skillTags=[]; projectEntries=[]; experienceEntries=[]; educationEntries=[]; photoBase64=null; nextId=1;
    customColor.value="#4F46E5"; syncPhotoPreview(); renderAll(); localStorage.removeItem(STORAGE_KEY);
    updateSaveStatus("✓ Reset complete"); closeModal("resetModal");
  });

  // Expose the contrast helper for inspection / extension without exposing state.
  window.getContrastTextColor = getContrastTextColor;

  restoreState();
  renderAll();
  persistState();
  console.info("Portfolio Maker initialized.");
})();
