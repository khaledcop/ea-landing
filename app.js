const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Replace these 3 links with your real sales/contact URLs.
const LINKS = {
  stripe: "https://buy.stripe.com/test_4gweYnasd7pa7I44gg",
  whatsapp: "https://wa.me/15555555555?text=Hi%2C%20I%20want%20AutoSniper%20EA",
  telegram: "https://t.me/your_username"
};

document.querySelectorAll(".js-stripe-link").forEach((el) => (el.href = LINKS.stripe));
document.querySelectorAll(".js-whatsapp-link").forEach((el) => (el.href = LINKS.whatsapp));
document.querySelectorAll(".js-telegram-link").forEach((el) => (el.href = LINKS.telegram));

const countdownEl = document.getElementById("countdown");
let seconds = 24 * 60 * 60 - 1;

function tick() {
  if (!countdownEl) return;
  const h = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  countdownEl.textContent = `${h}:${m}:${s}`;
  seconds = seconds > 0 ? seconds - 1 : 24 * 60 * 60 - 1;
}

tick();
setInterval(tick, 1000);

const navLinks = [...document.querySelectorAll(".nav a")];
const sectionIds = navLinks
  .map((a) => a.getAttribute("href"))
  .filter((href) => href && href.startsWith("#"))
  .map((href) => href.slice(1));

const sections = sectionIds
  .map((id) => document.getElementById(id))
  .filter(Boolean);

function setActiveLink(activeId) {
  navLinks.forEach((a) => {
    const isActive = a.getAttribute("href") === `#${activeId}`;
    a.classList.toggle("active", isActive);
  });
}

function onScroll() {
  let current = sections[0]?.id || "";
  for (const section of sections) {
    const top = section.getBoundingClientRect().top;
    if (top <= 140) current = section.id;
  }
  if (current) setActiveLink(current);
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
