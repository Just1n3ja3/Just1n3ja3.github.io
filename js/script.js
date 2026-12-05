document.documentElement.classList.add("js");

/* ---------- Settings ---------- */
const CONFIG = {
  // Set to true after adding assets/documents/resume.pdf
  resumeAvailable: false,
};

const $ = (selector) => document.querySelector(selector);

/* ---------- Footer year ---------- */
$("#year").textContent = new Date().getFullYear();

/* ---------- Mobile menu ---------- */
const toggle = $(".nav-toggle");
const menu = $("#nav-menu");

function setMenu(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}
toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    toggle.focus();
  }
});

const header = $(".site-header");
function updateHeader() {
  header.classList.toggle("scrolled", window.scrollY > 16);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

/* ---------- Scroll progress and back to top ---------- */
const progress = $(".scroll-progress span");
const backToTop = $(".back-to-top");
function updateScrollIndicators() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
  progress.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
  backToTop.classList.toggle("visible", window.scrollY > 600);
}
window.addEventListener("scroll", updateScrollIndicators, { passive: true });
backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
updateScrollIndicators();

/* ---------- Resume button ---------- */
if (!CONFIG.resumeAvailable) {
  const resume = $('a[download]');
  resume.removeAttribute("href");
  resume.removeAttribute("download");
  resume.setAttribute("aria-disabled", "true");
  resume.textContent = "Resume coming soon";
}

/* ---------- Project cards ---------- */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function list(items, className) {
  const ul = el("ul", className);
  items.forEach((item) => ul.append(el("li", "", item)));
  return ul;
}

function projectCard(p) {
  const card = el("article", "project-card");
  card.dataset.categories = p.technologies.join(",");
  card.dataset.project = p.title;
  const img = el("img");
  Object.assign(img, { src: p.image, alt: `Preview of ${p.title}`, loading: "lazy", width: 640, height: 360 });

  const body = el("div", "project-body");
  if (p.sample) body.append(el("span", "badge", "Sample placeholder"));
  body.append(
    el("h3", "", p.title),
    el("p", "", p.description),
    list(p.technologies, "tags"),
    el("p", "", `My role: ${p.role}`),
    list(p.features, "features")
  );

  const links = el("div", "project-links");
  [[p.github, "GitHub", "btn btn-secondary"], [p.demo, "Live Demo", "btn btn-primary"]]
    .filter(([url]) => url)
    .forEach(([url, label, className]) => {
      const a = el("a", className, label);
      Object.assign(a, { href: url, target: "_blank", rel: "noopener noreferrer" });
      links.append(a);
    });
  if (!links.children.length) links.append(el("p", "", "Links coming soon"));

  const details = el("button", "details-btn", "View project details");
  details.type = "button";
  details.dataset.project = p.title;
  body.append(details);
  body.append(links);
  card.append(img, body);
  return card;
}

$("#projects-grid").append(...PROJECTS.map(projectCard));

/* ---------- Project filtering ---------- */
const filterContainer = $(".project-filters");
const categories = [...new Set(PROJECTS.flatMap((p) => p.technologies))];
categories.forEach((category) => {
  const button = el("button", "filter-btn", category);
  button.type = "button";
  button.dataset.filter = category;
  button.setAttribute("aria-pressed", "false");
  filterContainer.append(button);
});

filterContainer.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  filterContainer.querySelectorAll("[data-filter]").forEach((item) => {
    const active = item === button;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  const selected = button.dataset.filter;
  document.querySelectorAll(".project-card").forEach((card) => {
    card.classList.toggle("hidden", selected !== "All" && !card.dataset.categories.split(",").includes(selected));
  });
});

/* ---------- Project details modal ---------- */
const modal = $("#project-modal");
const modalContent = modal.querySelector(".modal-content");
const modalClose = modal.querySelector(".modal-close");

function openProjectModal(project) {
  modalContent.replaceChildren();
  const img = el("img");
  Object.assign(img, { src: project.image, alt: `Preview of ${project.title}` });
  const body = el("div", "modal-body");
  body.append(el("h3", "", project.title), el("p", "", project.description));
  body.append(el("h3", "", "Technologies"), list(project.technologies, "tags"));
  body.append(el("h3", "", "Key features"), list(project.features, "features"));
  body.append(el("h3", "", "My contribution"), el("p", "", project.role));
  if (project.github) {
    const link = el("a", "btn btn-primary", "View on GitHub");
    Object.assign(link, { href: project.github, target: "_blank", rel: "noopener noreferrer" });
    body.append(link);
  }
  modalContent.append(img, body);
  modal.showModal();
  document.body.classList.add("modal-open");
  modalClose.focus();
}

$("#projects-grid").addEventListener("click", (event) => {
  const button = event.target.closest(".details-btn");
  if (!button) return;
  const project = PROJECTS.find((item) => item.title === button.dataset.project);
  if (project) openProjectModal(project);
});

function closeProjectModal() {
  if (modal.open) modal.close();
  document.body.classList.remove("modal-open");
}
modalClose.addEventListener("click", closeProjectModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeProjectModal();
});
modal.addEventListener("close", () => document.body.classList.remove("modal-open"));

/* ---------- Active navigation ---------- */
const navLinks = [...menu.querySelectorAll("a")];
const sections = [...document.querySelectorAll("main > section")];

function updateActive() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const current = atBottom
    ? sections.at(-1)
    : sections.filter((s) => s.getBoundingClientRect().top <= window.innerHeight * 0.35).at(-1);
  navLinks.forEach((a) => {
    const active = a.hash === `#${current?.id || "home"}`;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateActive, { passive: true });
updateActive();

/* ---------- Scroll reveal ---------- */
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e) => {
      e.target.classList.add("visible");
      observer.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".section-shell h2, .skill-card, .achievement-card, .timeline li, .project-card, .info-card, .contact-card").forEach((node) => {
    node.classList.add("reveal");
    observer.observe(node);
  });
}

/* ---------- Contact form ---------- */
const form = $("#contact-form");
const statusText = $("#form-status");
const button = form.querySelector('button[type="submit"]');
const fields = [...form.querySelectorAll("input:not([name='_gotcha']), textarea")];
const configured = !form.action.includes("YOUR_FORM_ID");

function setStatus(message, type = "") {
  statusText.textContent = message;
  statusText.className = type;
}

function validate(field) {
  const value = field.value.trim();
  let message = "";
  if (!value) message = "This field is required.";
  else if (field.type === "email" && (!field.validity.valid || !/^\S+@\S+\.\S+$/.test(value))) {
    message = "Enter a valid email address.";
  }
  field.setAttribute("aria-invalid", String(Boolean(message)));
  $(`#${field.id}-error`).textContent = message;
  return !message;
}

fields.forEach((field) => {
  const error = el("span", "field-error");
  error.id = `${field.id}-error`;
  field.setAttribute("aria-describedby", error.id);
  field.after(error);
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") validate(field);
  });
});

form.noValidate = true;
button.disabled = false;
setStatus(configured ? "" : "The contact form is not yet connected. Please use email.");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const invalid = fields.filter((field) => !validate(field));
  if (invalid.length) {
    invalid[0].focus();
    return setStatus("Please correct the highlighted fields.", "error");
  }
  if (!configured) {
    return setStatus("Message not sent: this form is not yet connected. Please use email.", "error");
  }
  button.disabled = true;
  button.textContent = "Sending...";
  setStatus("Sending...");
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Request failed");
    form.reset();
    setStatus("Thank you. Your message has been sent.", "success");
  } catch {
    setStatus("Your message could not be sent. Please try again or use email.", "error");
  } finally {
    button.disabled = false;
    button.textContent = "Send Message";
  }
});
