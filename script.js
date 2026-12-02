const body = document.body;
const year = document.getElementById("year");
const header = document.getElementById("siteHeader");
const enterArrow = document.getElementById("enterArrow");
const heroVideo = document.getElementById("heroVideo");

const modal = document.getElementById("contractModal");
const modalClose = document.getElementById("modalClose");
const modalTitle = document.getElementById("modalTitle");
const contractContent = document.getElementById("contractContent");
const contractButtons = document.querySelectorAll(".contract-button");

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);

year.textContent = new Date().getFullYear();

let introUnlocked = false;

function revealVideo() {
  body.classList.add("video-ready");
}

function updateHeaderVisibility() {
  const trigger = window.innerHeight * 0.18;
  if (window.scrollY > trigger) {
    header.classList.add("visible");
  } else {
    header.classList.remove("visible");
  }
}

function unlockIntro() {
  introUnlocked = true;
  body.classList.remove("intro-locked");
  updateHeaderVisibility();
}

function goToPlayer(event) {
  event.preventDefault();

  body.classList.add("entering");

  setTimeout(() => {
    unlockIntro();
    const target = document.getElementById("player");
    target.scrollIntoView({ behavior: "smooth", block: "start" });

    setTimeout(() => body.classList.remove("entering"), 650);
  }, 140);
}

function preventIfLocked(event) {
  if (introUnlocked) return;

  const actuallyAtIntro = window.scrollY < Math.max(40, window.innerHeight * 0.15);
  if (actuallyAtIntro) {
    event.preventDefault();
  }
}

function preventKeysIfLocked(event) {
  if (introUnlocked) return;

  const actuallyAtIntro = window.scrollY < Math.max(40, window.innerHeight * 0.15);
  if (!actuallyAtIntro) return;

  const blockedKeys = [
    "ArrowDown",
    "ArrowUp",
    "PageDown",
    "PageUp",
    "Home",
    "End",
    " ",
    "Spacebar"
  ];

  if (blockedKeys.includes(event.key)) {
    event.preventDefault();
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatContractText(raw) {
  let text = raw.replace(/\r\n/g, "\n");

  text = escapeHtml(text);
  text = text.replace(/^<!-- -->$/gm, "");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");

  const lines = text.split("\n");
  let html = "";
  let inUl = false;
  let inOl = false;

  function closeLists() {
    if (inUl) {
      html += "</ul>";
      inUl = false;
    }
    if (inOl) {
      html += "</ol>";
      inOl = false;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) {
      closeLists();
      continue;
    }

    if (line.startsWith("### ")) {
      closeLists();
      html += `<h3>${line.slice(4)}</h3>`;
      continue;
    }

    if (line.startsWith("## ")) {
      closeLists();
      html += `<h2>${line.slice(3)}</h2>`;
      continue;
    }

    if (line.startsWith("# ")) {
      closeLists();
      html += `<h1>${line.slice(2)}</h1>`;
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      if (!inOl) {
        closeLists();
        html += "<ol>";
        inOl = true;
      }
      html += `<li>${line.replace(/^\d+\.\s+/, "")}</li>`;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      if (!inUl) {
        closeLists();
        html += "<ul>";
        inUl = true;
      }
      html += `<li>${line.replace(/^[-*]\s+/, "")}</li>`;
      continue;
    }

    closeLists();
    html += `<p>${line}</p>`;
  }

  closeLists();

  return html || "<p class='error'>No contract content found.</p>";
}

let lastFocused = null;
let modalClearTimer = null;

async function openContract(path, title) {
  clearTimeout(modalClearTimer);
  lastFocused = document.activeElement;
  modalTitle.textContent = title;
  contractContent.innerHTML = `<p class="loading">Loading contract...</p>`;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  body.classList.add("modal-open");
  modalClose.focus({ preventScroll: true });

  try {
    const response = await fetch(path);

    if (!response.ok) {
      throw new Error("Unable to load contract.");
    }

    const text = await response.text();
    contractContent.innerHTML = formatContractText(text);
  } catch (error) {
    contractContent.innerHTML = `<p class="error">Could not load this contract.</p>`;
  }
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  body.classList.remove("modal-open");

  // clear only after the close animation, so the panel doesn't flash empty
  modalClearTimer = setTimeout(() => {
    contractContent.innerHTML = "";
    modal.querySelector(".modal-body").scrollTop = 0;
  }, 600);

  if (lastFocused) lastFocused.focus({ preventScroll: true });
}

contractButtons.forEach((button) => {
  button.addEventListener("click", () => {
    openContract(button.dataset.contract, button.dataset.title);
  });
});

modalClose.addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal.classList.contains("open")) {
    closeModal();
  }
});

if (heroVideo) {
  heroVideo.addEventListener("loadeddata", revealVideo, { once: true });
  heroVideo.addEventListener("canplay", revealVideo, { once: true });
}

window.addEventListener("load", () => {
  window.scrollTo(0, 0);
  setTimeout(revealVideo, 180);
});

enterArrow.addEventListener("click", goToPlayer);

window.addEventListener("wheel", preventIfLocked, { passive: false });
window.addEventListener("touchmove", preventIfLocked, { passive: false });
window.addEventListener("keydown", preventKeysIfLocked, { passive: false });
window.addEventListener("scroll", updateHeaderVisibility, { passive: true });

updateHeaderVisibility();

/* Reveal sections softly as they come into view */
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealItems = document.querySelectorAll("[data-reveal]");

if ("IntersectionObserver" in window && !prefersReducedMotion) {
  body.classList.add("reveal-ready");

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
}

/* Mark the nav link of the section currently in view */
const navLinks = document.querySelectorAll(".nav a");
const navSections = [...navLinks]
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window && navSections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );

  navSections.forEach((section) => navObserver.observe(section));
}

/* Short last section can't reach the middle of the viewport — mark it at page end */
window.addEventListener(
  "scroll",
  () => {
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (!atEnd || !navLinks.length) return;
    navLinks.forEach((link, i) => link.classList.toggle("is-active", i === navLinks.length - 1));
  },
  { passive: true }
);

/* Soft light on the social tiles that follows the pointer (mouse/trackpad only) */
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".elsewhere-icon").forEach((icon) => {
    icon.addEventListener("pointermove", (event) => {
      const rect = icon.getBoundingClientRect();
      icon.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      icon.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });
}
