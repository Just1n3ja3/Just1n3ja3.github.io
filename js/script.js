/* ---------- Settings ---------- */
const CONFIG = {
  // Set to true after adding assets/documents/resume.pdf
  resumeAvailable: false,
  // Shown in the interactive prompt (change if you rename it in index.html)
  prompt: "ju5t1n3@portfolio",
};

const $ = (selector) => document.querySelector(selector);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/* ---------- Footer year and panel clock ---------- */
$("#year").textContent = new Date().getFullYear();

const clock = $("#clock");
function updateClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  clock.setAttribute("datetime", now.toISOString());
}
updateClock();
setInterval(updateClock, 15000);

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
const resumeLink = $("a[download]");
if (!CONFIG.resumeAvailable) {
  resumeLink.removeAttribute("href");
  resumeLink.removeAttribute("download");
  resumeLink.setAttribute("aria-disabled", "true");
  resumeLink.textContent = "Resume coming soon";
}

/* ---------- Typed role ---------- */
const typed = $(".typed");
if (typed && !reduceMotion) {
  const text = typed.textContent;
  typed.textContent = "";
  let i = 0;
  const type = () => {
    typed.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(type, 45);
  };
  setTimeout(type, 500);
}

/* ---------- Project cards ---------- */
function list(items, className) {
  const ul = el("ul", className);
  items.forEach((item) => ul.append(el("li", "", item)));
  return ul;
}

function slug(title) {
  return title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "project";
}

function projectCard(p) {
  const card = el("article", "project-card");
  card.append(el("div", "pane-bar", `~/projects/${slug(p.title)}`));

  const img = el("img");
  Object.assign(img, { src: p.image, alt: `Preview of ${p.title}`, loading: "lazy", width: 640, height: 360 });
  // Fall back to the placeholder if an image path is wrong (file names are case-sensitive online)
  img.addEventListener("error", () => { img.src = "assets/images/project-placeholder.svg"; }, { once: true });

  const body = el("div", "project-body");
  if (p.sample) body.append(el("p", "badge", "# sample content: replace me"));
  body.append(el("h3", "", p.title), el("p", "", p.description));

  const meta = el("dl", "meta");
  [["stack", list(p.technologies, "tags")], ["role", document.createTextNode(p.role)], ["features", list(p.features, "features")]]
    .forEach(([key, value]) => {
      const dd = el("dd");
      dd.append(value);
      meta.append(el("dt", "", key), dd);
    });
  body.append(meta);

  const links = el("div", "project-links");
  [[p.github, "GitHub", "btn btn-secondary"], [p.demo, "Live Demo", "btn btn-primary"]]
    .filter(([url]) => url)
    .forEach(([url, label, className]) => {
      const a = el("a", className, label);
      Object.assign(a, { href: url, target: "_blank", rel: "noopener noreferrer" });
      links.append(a);
    });
  if (!links.children.length) links.append(el("p", "", "# links coming soon"));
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
if ("IntersectionObserver" in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e) => {
      e.target.classList.add("visible");
      observer.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll("main > section:not(.hero) .term, .project-card").forEach((node) => {
    node.classList.add("reveal");
    observer.observe(node);
  });
}

/* ---------- Interactive prompt ---------- */
(function initShell() {
  const form = $("#shell-form");
  if (!form) return;
  const input = $("#shell-input");
  const log = $("#shell-log");
  const DIRS = ["about", "skills", "projects", "achievements", "education", "contact"];
  const history = [];
  let cursor = 0;

  function print(text, className = "") {
    const line = el("div", className, text);
    log.append(line);
    while (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }

  function go(id) {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function cd(arg = "") {
    const dir = arg.replace(/^~?\/?/, "").replace(/^\.\//, "").replace(/\/$/, "");
    if (!dir) return go("home");
    if (DIRS.includes(dir)) return go(dir);
    print(`bash: cd: ${arg}: No such file or directory`, "err");
  }

  function openLink(name, pattern) {
    const link = document.querySelector(`.hero .social-links a[href*="${pattern}"]`);
    if (!link || link.href.includes("your-username")) return print(`${name}: link not set up yet.`, "err");
    print(`Opening ${link.href} ...`);
    window.open(link.href, "_blank", "noopener,noreferrer");
  }

  const commands = {
    help: () => print([
      "Available commands:",
      "  help            show this list",
      "  ls              list the sections",
      "  cd <section>    jump to a section (about, skills, projects ...)",
      "  whoami          who is this?",
      "  projects        list my projects",
      "  resume          download my resume",
      "  github          open my GitHub",
      "  linkedin        open my LinkedIn",
      "  sudo hire-me    you know you want to",
      "  clear           clear this screen",
    ].join("\n")),
    ls: () => print(DIRS.map((d) => `${d}/`).join("  ")),
    cd: (args) => cd(args[0]),
    whoami: () => print(`${$("#hero-title").textContent}\n${$(".role .sr-only").textContent}`),
    projects: () => {
      print(PROJECTS.map((p) => `- ${p.title}: ${p.description}`).join("\n"));
      go("projects");
    },
    resume: () => {
      if (!CONFIG.resumeAvailable) return print("resume: not available yet.", "err");
      print("Downloading resume.pdf ...");
      resumeLink.click();
    },
    github: () => openLink("github", "github.com"),
    linkedin: () => openLink("linkedin", "linkedin.com"),
    sudo: (args) => {
      if (args.join(" ").replace("-", " ") === "hire me") {
        print("[sudo] password for recruiter: ********");
        print("Access granted. Opening ~/contact ...", "ok");
        go("contact");
      } else {
        print("This incident will be reported.", "err");
      }
    },
    rm: (args) => print(
      args.includes("/") || args.includes("-rf")
        ? "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe"
        : "rm: cannot remove: Read-only file system",
      "err"
    ),
    echo: (args) => print(args.join(" ")),
    exit: () => print("logout: nice try. Type 'cd contact' to get in touch instead."),
    clear: () => log.replaceChildren(),
  };
  DIRS.forEach((dir) => { if (!commands[dir]) commands[dir] = () => cd(dir); });

  function run(raw) {
    const [name, ...args] = raw.split(/\s+/);
    const echo = el("div", "echo", `${CONFIG.prompt}:~$ ${raw}`);
    echo.setAttribute("aria-hidden", "true");
    log.append(echo);
    if (commands[name]) commands[name](args);
    else print(`bash: ${name}: command not found. Type 'help' for a list of commands.`, "err");
    log.scrollTop = log.scrollHeight;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    if (!raw) return;
    history.push(raw);
    cursor = history.length;
    run(raw);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && cursor > 0) {
      e.preventDefault();
      input.value = history[--cursor];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      cursor = Math.min(cursor + 1, history.length);
      input.value = history[cursor] || "";
    }
  });

  print("Welcome! Type 'help' to see what you can do here.");
})();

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
