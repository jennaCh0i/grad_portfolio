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
  try { from = sessionStorage.getItem("seg"); sessionStorage.removeItem("seg"); } catch (e) {}
  if (from !== null && Number(from) !== here && !reduce) {
    seg.classList.add("no-anim");
    seg.style.setProperty("--i", from);
    seg.offsetWidth; // apply the start position before animating
    seg.classList.remove("no-anim");
    // a timer, not requestAnimationFrame: rAF never fires in a background tab, which left the thumb stuck
    setTimeout(() => seg.style.setProperty("--i", here), 30);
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

// Work grid (home): deal the visible cards into 3 / 2 columns, each card to the shortest column
const work = document.querySelector(".work");
const cards = [...document.querySelectorAll(".card[data-tags]")];
const ordered = [...cards].sort((a, b) => a.style.getPropertyValue("--order") - b.style.getPropertyValue("--order"));
const parking = document.createElement("div");
parking.hidden = true;

function relayout() {
  if (!work) return;
  const n = window.matchMedia("(max-width: 900px)").matches ? 2 : 3;
  // keep the page's height while the cards are re-dealt, so the scroll position can't collapse
  work.style.minHeight = work.offsetHeight + "px";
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
    if (card.hidden) { parking.append(card); return; }
    const i = heights.indexOf(Math.min(...heights));
    columns[i].append(card);
    heights[i] += card.getBoundingClientRect().height || 1;
  });
  work.style.minHeight = "";
}
if (work) {
  work.after(parking);
  relayout();
  // Only re-deal when the WIDTH changes. On phones the address bar shows/hides while you scroll,
  // which fires "resize" with a new height only; re-dealing then emptied the grid for a moment,
  // the page got short, and the browser snapped you back to the top.
  let t, lastW = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(t); t = setTimeout(relayout, 150);
  });
}

// Work filters — they live in the nav and slide out when you hover "Work".
// On the home page they filter in place (cards glide to their new spots);
// elsewhere they're links to /?f=<filter>.
const navwrap = document.querySelector(".navwrap");
const sub = document.querySelector(".sub");
const subThumb = document.querySelector(".sub__thumb");
const subItems = [...document.querySelectorAll(".sub__item")];
const workTab = document.querySelector('[data-tab="work"]');
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let filter = "all";

function placeThumb(instant) {
  const on = subItems.find((x) => x.dataset.filter === filter);
  if (!on || !sub) return;
  if (instant) sub.classList.add("no-anim");
  sub.style.setProperty("--tx", on.offsetLeft + "px");
  sub.style.setProperty("--tw", on.offsetWidth + "px");
  if (instant) { sub.offsetWidth; sub.classList.remove("no-anim"); }
}
subItems.forEach((x, n) => x.style.setProperty("--n", n));

let closeT;
let openedAt = 0;
const open = () => { clearTimeout(closeT); if (!navwrap.classList.contains("is-open")) openedAt = Date.now(); navwrap.classList.add("is-open"); };
const close = (now) => {
  clearTimeout(closeT);
  if (work && filter !== "all") return; // keep it showing while a filter is on
  closeT = setTimeout(() => navwrap.classList.remove("is-open"), now ? 0 : 160);
};
if (navwrap && workTab) {
  placeThumb(true);
  workTab.addEventListener("mouseenter", open);
  sub.addEventListener("mouseenter", open);
  navwrap.addEventListener("mouseleave", () => close());
  navwrap.addEventListener("focusin", (e) => { if (e.target === workTab || sub.contains(e.target)) open(); });
  navwrap.addEventListener("focusout", (e) => { if (!navwrap.contains(e.relatedTarget)) close(); });
  // other tabs close it straight away
  navwrap.querySelectorAll(".seg__item:not([data-tab])").forEach((t) => t.addEventListener("mouseenter", () => close(true)));
  // touch / click on "Work" while on the home page: toggle the filters instead of reloading
  if (work) {
    workTab.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const justOpened = Date.now() - openedAt < 400; // a tap also fires mouseenter
      navwrap.classList.contains("is-open") && filter === "all" && !justOpened ? close(true) : open();
    }, true);
  }
}

const matches = (card, f) => f === "all" || card.dataset.tags.split(" ").includes(f);

function setFilter(f, animate) {
  filter = f;
  subItems.forEach((x) => x.classList.toggle("is-on", x.dataset.filter === f));
  placeThumb(!animate);
  try { history.replaceState(null, "", f === "all" ? "/" : "/?f=" + f); } catch (e) {}
  if (!work) return;
  const leaving = ordered.filter((c) => !c.hidden && !matches(c, f));
  const arriving = ordered.filter((c) => c.hidden && matches(c, f));
  const apply = () => {
    // FLIP: remember where cards were, re-deal, then glide them from old spot to new
    const before = new Map(ordered.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()]));
    leaving.forEach((c) => { c.hidden = true; c.classList.remove("is-leaving"); });
    arriving.forEach((c) => { c.hidden = false; c.classList.remove("is-arriving"); c.offsetWidth; c.classList.add("is-arriving"); });
    relayout();
    if (!animate) return;
    before.forEach((r, c) => {
      if (c.hidden) return;
      const n = c.getBoundingClientRect();
      const dx = r.left - n.left, dy = r.top - n.top;
      if (!dx && !dy) return;
      c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        { duration: 520, easing: "cubic-bezier(0.3, 0.75, 0.2, 1)" });
    });
  };
  if (animate && leaving.length && !reduceMotion) {
    leaving.forEach((c) => c.classList.add("is-leaving"));
    setTimeout(apply, 180);
  } else apply();
  if (f === "all") close();
}

subItems.forEach((x) => x.addEventListener("click", (e) => {
  if (!work) return; // not on home: follow the link to /?f=...
  e.preventDefault();
  if (x.dataset.filter !== filter) setFilter(x.dataset.filter, !reduceMotion);
}));

// arriving with ?f=motion
if (work) {
  const f = new URLSearchParams(location.search).get("f");
  if (f && subItems.some((x) => x.dataset.filter === f)) {
    setFilter(f, false);
    open();
  }
}
window.addEventListener("resize", () => placeThumb(true));
document.fonts && document.fonts.ready.then(() => placeThumb(true));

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

// Reels: one player; the list beside it swaps which piece plays (the 30s showreel loads first)
const stage = document.querySelector("[data-reel-stage]");
if (stage) {
  const title = document.querySelector("[data-reel-title]");
  const meta = document.querySelector("[data-reel-meta]");
  const picks = [...document.querySelectorAll(".reel-pick")];
  const playerFor = (src) => {
    if (src.startsWith("vimeo:") || /^\d+$/.test(src)) {
      const id = src.split(":").pop();
      return `<iframe src="https://player.vimeo.com/video/${id}?title=0&byline=0&portrait=0&dnt=1&autoplay=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Video"></iframe>`;
    }
    return `<video src="${src}" controls playsinline autoplay preload="metadata"></video>`;
  };
  picks.forEach((btn) => btn.addEventListener("click", () => {
    if (btn.classList.contains("is-on")) return;
    picks.forEach((b) => { b.classList.toggle("is-on", b === btn); b.toggleAttribute("aria-current", b === btn); });
    stage.innerHTML = playerFor(btn.dataset.src);
    title.textContent = btn.dataset.title;
    meta.textContent = btn.dataset.meta;
    if (window.matchMedia("(max-width: 900px)").matches) stage.scrollIntoView({ behavior: "smooth", block: "center" });
  }));
}
