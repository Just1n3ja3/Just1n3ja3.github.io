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

  body.append(links);
  card.append(img, body);
  return card;
}

$("#projects-grid").append(...PROJECTS.map(projectCard));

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
  });
  document.querySelectorAll(".skill-card, .achievement-card, .timeline li").forEach((node) => {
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
  }
});
