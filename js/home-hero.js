(function () {
  const HERO_TEXT = "Sunrays will make you see the clouds.";
  const TYPING_INTERVAL = 80;

  function addSnow(hero) {
    if (!hero) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const snow = document.createElement("div");
    snow.className = "hero-snow";
    snow.setAttribute("aria-hidden", "true");
    hero.prepend(snow);

    let visible = true;
    function playIfVisible() {
      snow.classList.toggle("paused", !visible || document.hidden);
    }

    function resize() {
      if (motion.matches) {
        snow.replaceChildren();
        return;
      }
      const width = document.documentElement.clientWidth;
      const height = hero.clientHeight;
      const count = Math.min(130, Math.max(12, Math.round(width * height / 10500)));
      snow.style.width = width + "px";
      snow.style.setProperty("--fall", (height + 32) + "px");
      while (snow.childElementCount > count) snow.lastChild.remove();
      while (snow.childElementCount < count) {
        const flake = document.createElement("i");
        const depth = Math.random();
        const crystal = snow.childElementCount % 9 === 4;
        if (crystal) flake.className = "crystal";
        const size = crystal ? 8 + depth * 6 : 1.4 + depth * 2.8;
        flake.style.left = Math.random() * 100 + "%";
        flake.style.opacity = 0.2 + depth * 0.5;
        flake.style.setProperty("--size", size + "px");
        flake.style.setProperty("--sway", (Math.random() - .5) * Math.min(95, width * .13) + "px");
        flake.style.setProperty("--time", Math.max(7, (height + 32) / (18 + depth * 32)) + "s");
        flake.style.setProperty("--delay", -Math.random() * 45 + "s");
        snow.append(flake);
      }
    }

    new ResizeObserver(resize).observe(hero);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      playIfVisible();
    }).observe(hero);
    document.addEventListener("visibilitychange", playIfVisible);
    motion.addEventListener("change", resize);
  }

  function init() {
    const el = document.getElementById("hero-typing");
    const arrow = document.getElementById("scroll-arrow");
    const postList = document.getElementById("post-list");
    const body = document.body;

    if (!el) return;

    if (body) {
      body.classList.add("accessibility-delayed");
    }

    function revealAccessibility() {
      if (body) {
        body.classList.remove("accessibility-delayed");
      }
    }

    let index = 0;
    function typeNext() {
      if (index < HERO_TEXT.length) {
        el.textContent += HERO_TEXT[index];
        index++;
        setTimeout(typeNext, TYPING_INTERVAL);
      } else {
        el.classList.add("typing-done");
        if (arrow && window.matchMedia("(min-width: 769px)").matches) {
          arrow.classList.add("visible");
        }
        revealAccessibility();
      }
    }

    typeNext();
    addSnow(el.closest(".home-hero"));

    if (arrow && postList) {
      arrow.addEventListener("click", function () {
        const header = document.querySelector(".header");
        const postTop = postList.getBoundingClientRect().top + window.scrollY;
        let offset = 0;

        if (header) {
          const headerRect = header.getBoundingClientRect();
          const headerStyles = window.getComputedStyle(header);
          const topValue = parseFloat(headerStyles.top) || 0;
          offset = headerRect.height + topValue;
        }

        const target = Math.max(0, postTop - offset);
        window.scrollTo({ top: target, behavior: "smooth" });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
