document.documentElement.classList.add("js");
/* Fortitudo Studios Drama — site behaviour
   -------------------------------------------------------------------------
   1. Footer year
   2. Sticky header state
   3. Mobile navigation
   4. EmailJS enquiry + lead-magnet forms
   5. Follow-spot (pointer, touch drift, opening cue)
   6. Scroll reveal
   -------------------------------------------------------------------------
*/

const EMAILJS = {
  PUBLIC_KEY: "N7BQYsyCGc0luSO4R",
  SERVICE_ID: "service_j5nb1ym",
  TEMPLATE_ID: "template_xbx0kfk"
};

document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = new Date().getFullYear();
});

const header = document.querySelector("[data-header]");

const setHeaderState = () => {
  if (!header || header.classList.contains("solid")) return;
  header.classList.toggle("is-scrolled", window.scrollY > 24);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

const navToggle = document.querySelector("[data-nav-toggle]");
const siteNav = document.querySelector("[data-site-nav]");

if (navToggle && siteNav) {
  const setNav = (open) => {
    navToggle.setAttribute("aria-expanded", String(open));
    siteNav.classList.toggle("is-open", open);
  };

  navToggle.addEventListener("click", () => {
    setNav(navToggle.getAttribute("aria-expanded") !== "true");
  });

  siteNav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") setNav(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setNav(false);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) setNav(false);
  });
}

const emailjsReady = () =>
  typeof window.emailjs !== "undefined" && typeof window.emailjs.send === "function";

if (emailjsReady()) {
  try {
    window.emailjs.init({ publicKey: EMAILJS.PUBLIC_KEY });
  } catch (err) {
    window.emailjs.init(EMAILJS.PUBLIC_KEY);
  }
}

const setStatus = (el, state, text) => {
  if (!el) return;
  el.dataset.state = state;
  el.textContent = text;
};

const composeMessage = (data) => {
  const lines = [];
  if (data.interest) lines.push("Interested in: " + data.interest);
  if (data.learner) lines.push("Learner name: " + data.learner);
  if (data.grade) lines.push("Grade / age: " + data.grade);
  if (data.deadline) lines.push("Deadline or event: " + data.deadline);
  if (data.format) lines.push("Preferred format: " + data.format);
  if (lines.length) lines.push("");
  lines.push(data.message || "");
  lines.push("");
  lines.push("— Sent from the Fortitudo Studios Drama website");
  return lines.join("\n");
};

document.querySelectorAll("[data-emailjs-form]").forEach((form) => {
  const status = form.querySelector("[data-form-status]");
  const button = form.querySelector("button[type=submit]");
  const buttonLabel = button ? button.textContent : "";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (form.querySelector("[name=company]") && form.querySelector("[name=company]").value) {
      setStatus(status, "success", "Thank you — your message has been sent.");
      return;
    }

    if (!emailjsReady()) {
      setStatus(
        status,
        "error",
        "The form could not load. Please WhatsApp or call 072 243 6950 instead."
      );
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());

    if (button) {
      button.disabled = true;
      button.textContent = "Sending…";
    }
    setStatus(status, "sending", "Sending your enquiry…");

    const params = {
      name: data.name || "",
      email: data.email || "",
      phone: data.phone || "",
      subject: form.dataset.subject || "Fortitudo Studios Drama enquiry",
      message: composeMessage(data)
    };

    try {
      await window.emailjs.send(EMAILJS.SERVICE_ID, EMAILJS.TEMPLATE_ID, params);
      form.reset();
      setStatus(
        status,
        "success",
        form.dataset.successMessage ||
          "Thank you — your enquiry has been sent. You will get a reply within one working day."
      );
      if (form.dataset.download && status) {
        const link = document.createElement("a");
        link.href = form.dataset.download;
        link.className = "button primary";
        link.setAttribute("download", "");
        link.style.marginTop = "12px";
        link.textContent = "Download it now";
        status.appendChild(document.createElement("br"));
        status.appendChild(link);
      }
    } catch (err) {
      console.error("EmailJS error", err);
      setStatus(
        status,
        "error",
        "Something went wrong sending that. Please WhatsApp 072 243 6950 or email gertjiefourie@icloud.com."
      );
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = buttonLabel;
      }
    }
  });
});

/* Follow-spot: the stage is dark except where the spot lands.
   The beam pivots from a fixed lamp above the stage; dust glows where it crosses the beam.
   Desktop: follows the pointer with a soft lag. Touch: drifts on its own, tap to move it.
   First visit per session: curtains open, the spot flickers on, the headline lights up.
   Reduced motion: lit, still, centred, no curtains. Paused while the hero is off-screen. */
(() => {
  const stage = document.querySelector("[data-stage]");
  if (!stage) return;
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const curtain = stage.querySelector("[data-curtain]");
  const title = stage.querySelector("[data-light-title]");
  const canvas = stage.querySelector("[data-motes]");
  const ctx = canvas && canvas.getContext("2d");

  let W = 0, H = 0;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    if (canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  const set = (x, y) => {
    stage.style.setProperty("--spot-x", x.toFixed(2) + "%");
    stage.style.setProperty("--pool-y", y.toFixed(2) + "%");
    // Beam pivots from the lamp at (50%, -6%) toward the pool.
    const dx = ((x - 50) / 100) * W;
    const dy = ((y + 6) / 100) * H;
    const deg = (-Math.atan2(dx, dy) * 180) / Math.PI;
    stage.style.setProperty("--beam-rot", deg.toFixed(2) + "deg");
  };

  resize();
  if (reduce) {
    if (curtain) curtain.remove();
    stage.classList.add("is-lit");
    set(50, 74);
    return;
  }
  new ResizeObserver(resize).observe(stage);

  // Headline: split into words so they can light up in turn during the opening cue.
  if (title && root.classList.contains("fs-cue")) {
    title.setAttribute("aria-label", title.textContent.trim());
    const words = title.textContent.trim().split(/\s+/);
    title.innerHTML = words.map((w, i) => `<span class="lw" aria-hidden="true" style="--i:${i}">${w}</span>`).join(" ");
  }

  // Opening cue, once per session.
  if (root.classList.contains("fs-cue")) {
    try { sessionStorage.setItem("fs-cue", "1"); } catch (e) { /* storage blocked */ }
    stage.classList.add("is-dark");
    requestAnimationFrame(() => setTimeout(() => stage.classList.add("is-opening"), 350));
    setTimeout(() => {
      stage.classList.remove("is-dark");
      stage.classList.add("is-lit", "is-cue");
    }, 1700);
    setTimeout(() => { root.classList.remove("fs-cue"); if (curtain) curtain.remove(); }, 3400);
  } else {
    if (curtain) curtain.remove();
    stage.classList.add("is-lit");
  }

  const cur = { x: 50, y: 74 };
  const target = { x: 50, y: 74 };
  let pointerAt = 0;
  let visible = true;
  let raf = 0;
  const t0 = performance.now();
  const clampX = (v) => Math.min(80, Math.max(20, v));
  const clampY = (v) => Math.min(88, Math.max(56, v));
  const toStage = (e) => {
    const r = stage.getBoundingClientRect();
    target.x = clampX(((e.clientX - r.left) / r.width) * 100);
    target.y = clampY(56 + ((e.clientY - r.top) / r.height) * 32);
    pointerAt = performance.now();
  };
  if (!coarse) stage.addEventListener("pointermove", toStage, { passive: true });
  stage.addEventListener("pointerdown", toStage, { passive: true });

  // Dust motes.
  const N = coarse || W < 760 ? 55 : 120;
  const motes = Array.from({ length: N }, () => ({
    x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.4,
    vx: (Math.random() - 0.5) * 0.00012, vy: -0.00004 - Math.random() * 0.00012, ph: Math.random() * 6.28,
  }));
  const drawMotes = (t) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (!stage.classList.contains("is-lit")) return;
    const sx = 0.5 * W, sy = -0.06 * H;
    const tx = (cur.x / 100) * W, ty = (cur.y / 100) * H;
    const ax = tx - sx, ay = ty - sy, len = Math.hypot(ax, ay) || 1;
    const ux = ax / len, uy = ay / len;
    ctx.globalCompositeOperation = "lighter";
    for (const m of motes) {
      m.x += m.vx + Math.sin(t * 0.0004 + m.ph) * 0.00006; m.y += m.vy;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -0.02) m.x = 1.02; else if (m.x > 1.02) m.x = -0.02;
      const px = m.x * W, py = m.y * H;
      const along = (px - sx) * ux + (py - sy) * uy;
      if (along < 0 || along > len * 1.05) continue;
      const perp = Math.abs((px - sx) * uy - (py - sy) * ux);
      const half = 18 + along * 0.38; // cone widens with distance from the lamp
      const k = 1 - perp / half;
      if (k <= 0) continue;
      const a = Math.min(1, k * 1.4) * (0.35 + 0.5 * Math.sin(t * 0.002 + m.ph) ** 2);
      ctx.fillStyle = `rgba(255, 232, 175, ${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, m.r, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  };

  const loop = (now) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const idle = now - pointerAt > (coarse ? 3500 : 4000);
    if (idle) {
      const t = (now - t0) / 1000;
      target.x = 50 + Math.sin(t * 0.35) * 22;
      target.y = 74 + Math.sin(t * 0.61) * 8;
    }
    const k = idle ? 0.025 : 0.09;
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    set(cur.x, cur.y);
    drawMotes(now);
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(stage);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  set(cur.x, cur.y);
  start();
})();

/* Scroll reveal ----------------------------------------------------------- */
(() => {
  const nodes = document.querySelectorAll("[data-reveal]");
  if (!nodes.length) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    nodes.forEach((n) => n.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );
  nodes.forEach((n) => io.observe(n));
})();
