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

let entering = false;

/* One way in: the arrow, a swipe, the wheel or a key all play the same entrance */
function enterSite() {
  if (introUnlocked || entering) return;
  entering = true;

  const player = document.getElementById("player");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    unlockIntro();
    player.scrollIntoView({ behavior: "instant", block: "start" });
    entering = false;
    return;
  }

  // dip to black, jump while the screen is dark, come up on the store
  body.classList.add("cutting");

  setTimeout(() => {
    unlockIntro();
    player.scrollIntoView({ behavior: "instant", block: "start" });
    updateHeaderVisibility();
    body.classList.remove("cutting");
    entering = false;
  }, 240);
}

function goToPlayer(event) {
  event.preventDefault();
  enterSite();
}

function onIntroWheel(event) {
  if (introUnlocked) return;
  event.preventDefault();
  if (event.deltaY > 8) enterSite();
}

let touchStartY = null;

function onIntroTouchStart(event) {
  touchStartY = event.touches[0].clientY;
}

function onIntroTouchMove(event) {
  if (introUnlocked) return;
  event.preventDefault();
  if (touchStartY !== null && touchStartY - event.touches[0].clientY > 24) {
    touchStartY = null;
    enterSite();
  }
}

function onIntroKey(event) {
  if (introUnlocked) return;

  const enterKeys = ["ArrowDown", "PageDown", " ", "Spacebar", "Enter"];
  const holdKeys = ["ArrowUp", "PageUp", "Home", "End"];

  if (enterKeys.includes(event.key) && event.target === document.body) {
    event.preventDefault();
    enterSite();
  } else if (holdKeys.includes(event.key)) {
    event.preventDefault();
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* Template fields: some are known up front, the rest are filled in at checkout */
const PLACEHOLDER_LABELS = {
  CONTRACT_DATE: "Date",
  CUSTOMER_ALIAS: "Artist name",
  CUSTOMER_FULLNAME: "Artist full name",
  CUSTOMER_ADDRESS: "Artist address",
  PRODUCT_OWNER_FULLNAME: "Producer full name",
  PRODUCT_TITLE: "Beat title",
  PRODUCT_PRICE: "Price",
  PRODUCT_PRICE_WORD: "Price in words",
  STATE_PROVINCE_COUNTRY: "Jurisdiction",
  PUBLISHING_RIGHTS: "Publishing split",
  SAMPLES_DEFINITION: "Samples clause",
  FILE_TYPE: "File types"
};

function fillPlaceholders(text, known) {
  return text.replace(/\{([A-Z_]+)\}/g, (match, key) => {
    if (known[key]) return known[key];
    const label =
      PLACEHOLDER_LABELS[key] ||
      key.toLowerCase().replace(/_/g, " ").replace(/^\w/, (ch) => ch.toUpperCase());
    return `<span class="ph">${label}</span>`;
  });
}

function formatContractText(raw, title = "") {
  let text = raw.replace(/\r\n/g, "\n");

  // drop empty comment separators before escaping, or they show up as text
  text = text.replace(/^\s*<!--\s*-->\s*$/gm, "");
  text = escapeHtml(text);
  text = fillPlaceholders(text, {
    PRODUCER_ALIAS: "sonbahar",
    LICENSE_NAME: escapeHtml(title)
  });
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");

  const lines = text.split("\n");
  let html = "";
  let inUl = false;
  let inOl = false;
  let olKind = "";
  let lastClause = 0;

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
      // Keep the source numbering across blank lines. Indented items (or a
      // number lower than the current clause) are sub-points: a, b, c.
      const n = parseInt(line, 10);
      const sub = /^\s/.test(lines[i]) || (lastClause > 0 && n <= lastClause);
      const kind = sub ? "sub" : "clause";
      if (!sub) lastClause = n;

      if (!inOl || olKind !== kind) {
        closeLists();
        html += sub ? `<ol class="sub" type="a" start="${n}">` : `<ol start="${n}">`;
        inOl = true;
        olKind = kind;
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

const modalBody = document.getElementById("modalBody");
const modalProgress = document.getElementById("modalProgress");

function updateModalProgress() {
  const max = modalBody.scrollHeight - modalBody.clientHeight;
  const progress = max > 0 ? modalBody.scrollTop / max : 0;
  modalProgress.style.transform = `scaleX(${progress})`;
}

modalBody.addEventListener("scroll", updateModalProgress, { passive: true });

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
  modal.querySelector(".modal-panel").focus({ preventScroll: true });

  try {
    const response = await fetch(path);

    if (!response.ok) {
      throw new Error("Unable to load contract.");
    }

    const text = await response.text();
    contractContent.innerHTML = formatContractText(text, title);
    updateModalProgress();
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
    modalBody.scrollTop = 0;
    updateModalProgress();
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

/* Footage: show it only once it really plays. iOS can refuse autoplay
   (Low Power Mode, data saver) — then the first touch starts it. */
if (heroVideo) {
  heroVideo.muted = true;
  heroVideo.addEventListener("playing", revealVideo, { once: true });

  const tryPlay = () => {
    const attempt = heroVideo.play();
    if (attempt && attempt.catch) attempt.catch(() => {});
  };

  tryPlay();
  heroVideo.addEventListener("canplay", tryPlay, { once: true });

  const playOnGesture = () => {
    if (heroVideo.paused) tryPlay();
    ["touchstart", "pointerdown", "keydown"].forEach((type) =>
      window.removeEventListener(type, playOnGesture)
    );
  };
  ["touchstart", "pointerdown", "keydown"].forEach((type) =>
    window.addEventListener(type, playOnGesture, { passive: true })
  );

  // coming back to the tab, iOS sometimes leaves it paused
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && heroVideo.paused && !introUnlocked) tryPlay();
  });
}

window.addEventListener("load", () => {
  window.scrollTo(0, 0);
});

enterArrow.addEventListener("click", goToPlayer);

window.addEventListener("wheel", onIntroWheel, { passive: false });
window.addEventListener("touchstart", onIntroTouchStart, { passive: true });
window.addEventListener("touchmove", onIntroTouchMove, { passive: false });
window.addEventListener("keydown", onIntroKey);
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

/* Player: show a quiet skeleton until the store has loaded */
const playerInner = document.getElementById("playerInner");
const playerFrame = document.getElementById("playerFrame");

if (playerInner && playerFrame) {
  const showPlayer = () => playerInner.classList.remove("is-loading");
  playerFrame.addEventListener("load", () => setTimeout(showPlayer, 250), { once: true });
  // never leave the skeleton up if the load event is missed
  setTimeout(showPlayer, 8000);
}
