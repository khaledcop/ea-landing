const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

const cursorGlow = document.querySelector(".cursor-glow");
if (cursorGlow && window.matchMedia("(pointer: fine)").matches) {
  window.addEventListener("mousemove", (event) => {
    cursorGlow.style.left = `${event.clientX}px`;
    cursorGlow.style.top = `${event.clientY}px`;
  });
}

const revealEls = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  },
  { threshold: 0.15 }
);
revealEls.forEach((el) => revealObserver.observe(el));

const tiltCards = document.querySelectorAll(".tilt-card");
tiltCards.forEach((card) => {
  card.addEventListener("mousemove", (event) => {
    const rect = card.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rx = (py - 0.5) * -6;
    const ry = (px - 0.5) * 6;
    card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  });
});

const parallaxEls = document.querySelectorAll("[data-speed]");
window.addEventListener(
  "scroll",
  () => {
    const y = window.scrollY;
    parallaxEls.forEach((el) => {
      const speed = Number(el.getAttribute("data-speed")) || 0;
      const offset = y * speed;
      el.style.transform = `translateY(${offset}px)`;
    });
  },
  { passive: true }
);

const navLinks = [...document.querySelectorAll(".nav a")];
const sections = navLinks
  .map((item) => item.getAttribute("href"))
  .filter((href) => href && href.startsWith("#"))
  .map((href) => document.querySelector(href))
  .filter(Boolean);

function refreshActiveNav() {
  let current = sections[0]?.id || "";
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= 130) current = section.id;
  }
  navLinks.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${current}`);
  });
}

window.addEventListener("scroll", refreshActiveNav, { passive: true });
refreshActiveNav();

async function startCheckout() {
  const buttons = document.querySelectorAll(".js-buy");
  buttons.forEach((button) => {
    button.disabled = true;
    button.textContent = "Preparing Checkout...";
  });

  try {
    const response = await fetch("/.netlify/functions/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });

    const data = await response.json();
    if (!response.ok || !data.url) {
      throw new Error(data.error || "Unable to create checkout session.");
    }

    window.location.href = data.url;
  } catch (error) {
    console.error(error);
    alert("Checkout failed. Please try again in a moment.");
    buttons.forEach((button) => {
      button.disabled = false;
      button.textContent = "Buy With Stripe";
    });
  }
}

document.querySelectorAll(".js-buy").forEach((button) => {
  button.addEventListener("click", startCheckout);
});
