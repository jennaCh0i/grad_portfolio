// Contact links — fill these in once and every Email / LinkedIn / Résumé link on the site updates.
const LINKS = {
  email: "jennachoi814@gmail.com",
  linkedin: "https://www.linkedin.com/in/jenna-choi-558182250/",
  resume: "/assets/Jenna_Choi_Resume.pdf",
};

document.querySelectorAll("[data-link]").forEach((el) => {
  const value = LINKS[el.dataset.link];
  if (!value) return;
  el.href = el.dataset.link === "email" ? `mailto:${value}` : value;
});

// Live local time, e.g. "Pasadena. 5:17:02 PM"
document.querySelectorAll("[data-clock]").forEach((el) => {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: el.dataset.tz || undefined,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
  const tick = () => { el.textContent = `${el.dataset.city}. ${fmt.format(new Date())}`; };
  tick();
  setInterval(tick, 1000);
});

// Main nav: the white thumb slides from the tab you came from to this page's tab,
// and slides before leaving when you click another tab.
const seg = document.querySelector(".seg");
if (seg) {
  const here = Number(seg.dataset.i);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let from = null;
  try { from = sessionStorage.getItem("seg"); } catch (e) {}
  if (from !== null && Number(from) !== here && !reduce) {
    seg.classList.add("no-anim");
    seg.style.setProperty("--i", from);
    seg.offsetWidth; // apply the start position before animating
    seg.classList.remove("no-anim");
    requestAnimationFrame(() => seg.style.setProperty("--i", here));
  }
  seg.querySelectorAll(".seg__item").forEach((a) => {
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      try { sessionStorage.setItem("seg", Number(seg.style.getPropertyValue("--i"))); } catch (err) {}
      if (a.classList.contains("is-here") && location.pathname === a.getAttribute("href")) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      if (reduce) return;
      e.preventDefault();
      seg.style.setProperty("--i", a.dataset.i);
      setTimeout(() => { location.href = a.href; }, 200);
    });
  });
  // coming back with the browser's back button: put the thumb where it belongs
  window.addEventListener("pageshow", (e) => { if (e.persisted) seg.style.setProperty("--i", here); });
}

// Work grid (home): deal the cards into 3 / 2 columns, each card to the shortest column
const work = document.querySelector(".work");
const cards = [...document.querySelectorAll(".card[data-tags]")];
const ordered = [...cards].sort((a, b) => a.style.getPropertyValue("--order") - b.style.getPropertyValue("--order"));

function relayout() {
  if (!work) return;
  const n = window.matchMedia("(max-width: 900px)").matches ? 2 : 3;
  work.style.setProperty("--cols", n);
  work.querySelectorAll(".work__col").forEach((c) => c.remove());
  const columns = Array.from({ length: n }, () => {
    const c = document.createElement("div");
    c.className = "work__col";
    work.append(c);
    return c;
  });
  const heights = new Array(n).fill(0);
  ordered.forEach((card) => {
    const i = heights.indexOf(Math.min(...heights));
    columns[i].append(card);
    heights[i] += card.getBoundingClientRect().height || 1;
  });
}
if (work) {
  relayout();
  let t;
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(relayout, 150); });
}

// Home + Reels: card videos play on their own while they're on screen
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else { v.pause(); }
  }), { threshold: 0.25 });
  document.querySelectorAll("video[data-inview-play]").forEach((v) => io.observe(v));
}

// Card videos that only play on hover (or while on screen, on touch devices)
const hoverVideos = [...document.querySelectorAll("video[data-hover-play]")];
const canHover = window.matchMedia("(hover: hover)").matches;
const play = (v) => { v.preload = "auto"; v.play().catch(() => {}); };
const stop = (v) => { v.pause(); v.currentTime = v.closest(".fig") ? 0.1 : 0; };
if (canHover) {
  hoverVideos.forEach((v) => {
    const card = v.closest(".card, .fig") || v;
    card.addEventListener("mouseenter", () => play(v));
    card.addEventListener("mouseleave", () => stop(v));
    card.addEventListener("focusin", () => play(v));
    card.addEventListener("focusout", () => stop(v));
  });
} else if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) =>
    entries.forEach((e) => (e.isIntersecting ? play(e.target) : stop(e.target))), { threshold: 0.6 });
  hoverVideos.forEach((v) => io.observe(v));
}

// Project pages: highlight the section you're reading in the left shortcuts
const sectionLinks = [...document.querySelectorAll("[data-section]")];
if (sectionLinks.length && "IntersectionObserver" in window) {
  const targets = sectionLinks.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
  const mark = (id) => sectionLinks.forEach((a) => a.classList.toggle("is-here", a.dataset.section === id));
  const io = new IntersectionObserver((entries) => {
    const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (hit) mark(hit.target.id);
  }, { rootMargin: "-15% 0px -70% 0px" });
  targets.forEach((t) => io.observe(t));
  mark(targets[0] && targets[0].id);
  // at the very bottom, highlight the last section
  window.addEventListener("scroll", () => {
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) mark(targets[targets.length - 1].id);
  }, { passive: true });
}
