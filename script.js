/* ==========================================================================
   Reparación de línea blanca · «Tablero de diagnóstico»
   Todo el JS en un solo archivo. La página se ve completa aunque anime.js,
   Lenis o este archivo fallen (los estados ocultos solo existen con la clase js).
   ========================================================================== */
"use strict";

/* ÚNICA constante con el número de WhatsApp (formato internacional sin +). */
const WHATSAPP_NUMBER = "525521969152";
const DEFAULT_MSG = "Hola, quiero que revisen un equipo de línea blanca.";
const waLink = (texto) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;

window.__lbReady = true;

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const HAS_WA = !!WHATSAPP_NUMBER;
  const hasAnime = () => typeof window.anime === "function";

  let lenis = null;
  let vh = innerHeight;
  let dirty = true;
  const pointer = { x: -999, y: -999, nx: 0, ny: 0, last: 0 };

  /* ---------------------------------------------------------------
     WhatsApp: todos los [data-wa] reciben su href
     --------------------------------------------------------------- */
  function wireWhatsApp() {
    $$("[data-wa]").forEach((a) => {
      if (!HAS_WA) { a.hidden = true; return; }
      if (a.hasAttribute("data-wa-dynamic")) return;
      a.href = waLink(a.dataset.msg || DEFAULT_MSG);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
    if (!HAS_WA) {
      $$("[data-needs-wa]").forEach((e) => { e.hidden = true; });
      $$(".no-wa").forEach((e) => { e.hidden = false; });
    }
  }

  /* ---------------------------------------------------------------
     Cargador (≤ 2.2 s) y entrada del hero
     --------------------------------------------------------------- */
  let readyDone = false;
  function setReady() {
    if (readyDone) return;
    readyDone = true;
    root.classList.remove("is-loading");
    root.classList.add("is-ready");
    heroEntrance();
    setTimeout(() => { const w = $("#waFloat"); if (w) w.classList.add("is-in"); }, 500);
    setTimeout(showWaTip, 4000);
    setTimeout(revealGeo, 300);
  }

  function runLoader() {
    const loader = $("#loader");
    if (!loader) { setReady(); return; }
    const num = $("#loaderNum"), status = $("#loaderStatus"), arc = $("#loaderArc"), lvl = $("#loaderLevel");
    const msgs = [[0, "Encendiendo sistema…"], [40, "Revisando conexiones…"], [85, "Todo en marcha"]];
    let finished = false;
    const setV = (v) => {
      v = clamp(v, 0, 100);
      num.textContent = String(Math.round(v)).padStart(3, "0") + "%";
      arc.style.strokeDashoffset = String(100 - v);
      lvl.style.setProperty("--lv", (v / 100).toFixed(3));
      let m = msgs[0][1];
      msgs.forEach(([t, s]) => { if (v >= t) m = s; });
      if (status.textContent !== m) status.textContent = m;
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      setV(100);
      loader.classList.add("is-done");
      setTimeout(() => {
        loader.classList.add("is-open");
        setReady();
        setTimeout(() => loader.classList.add("is-gone"), 760);
      }, 250);
    };
    const total = reduce ? 450 : 1100;
    if (hasAnime()) {
      const st = { v: 0 };
      anime({ targets: st, v: 100, duration: total, easing: "easeInOutCubic", update: () => setV(st.v), complete: finish });
    } else {
      const t0 = performance.now();
      const step = (t) => {
        const k = clamp((t - t0) / total);
        setV(k * 100);
        k < 1 ? requestAnimationFrame(step) : finish();
      };
      requestAnimationFrame(step);
    }
    setTimeout(finish, 1500); // respaldo
    setTimeout(setReady, 2200); // respaldo final
  }

  function heroEntrance() {
    const hero = $(".hero");
    const enter = $(".hero .machine__enter");
    if (!hero || !enter) return;
    const done = () => hero.classList.add("hud-in");
    if (hasAnime() && !reduce) {
      anime({ targets: enter, opacity: [0, 1], rotateX: [18, 0], scale: [0.9, 1], duration: 1100, delay: 500, easing: "easeOutExpo", complete: done });
      setTimeout(done, 2200);
    } else {
      hero.classList.add("machine-in", "hud-in");
    }
    // Respaldo: si por algo la máquina sigue invisible, se muestra
    setTimeout(() => { hero.classList.add("hud-in"); if (getComputedStyle(enter).opacity === "0") hero.classList.add("machine-in"); }, 3200);
  }

  /* ---------------------------------------------------------------
     Utilidades de texto: palabras
     --------------------------------------------------------------- */
  function splitWords(el) {
    if (el.dataset.split) return;
    const text = el.textContent.trim().replace(/\s+/g, " ");
    el.dataset.split = "1";
    el.setAttribute("aria-label", text);
    el.textContent = "";
    text.split(" ").forEach((word, i, arr) => {
      const s = document.createElement("span");
      s.className = "w";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--wi", i);
      s.textContent = word + (i < arr.length - 1 ? " " : "");
      el.appendChild(s);
    });
  }

  /* ---------------------------------------------------------------
     Sistema de reveal con IntersectionObserver + respaldo por geometría
     --------------------------------------------------------------- */
  let revealables = [];
  let revealIO = null;
  function reveal(el) {
    if (el.classList.contains("is-revealed")) return;
    el.classList.add("is-revealed");
    if (revealIO) revealIO.unobserve(el);
  }
  function revealGeo() {
    const h = innerHeight;
    revealables.forEach((el) => {
      if (el.classList.contains("is-revealed")) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.96 && r.bottom > 0) reveal(el);
    });
  }
  function initReveal() {
    revealables = $$("[data-reveal]");
    revealables.forEach((el) => {
      if (el.dataset.reveal === "words") splitWords(el);
      const d = parseInt(el.dataset.delay || "0", 10);
      if (d) {
        el.style.setProperty("--wd", d + "ms");
        if (!["words", "mask"].includes(el.dataset.reveal)) el.style.transitionDelay = d + "ms";
      }
    });
    if (reduce) { revealables.forEach(reveal); return; }
    if ("IntersectionObserver" in window) {
      revealIO = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) reveal(e.target); });
      }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
      revealables.forEach((el) => revealIO.observe(el));
    }
    setTimeout(revealGeo, 2000);
    setTimeout(revealGeo, 4000);
  }

  /* ---------------------------------------------------------------
     Scroll suave (Lenis) y anclas
     --------------------------------------------------------------- */
  function initLenis() {
    if (reduce || typeof window.Lenis !== "function") return;
    try {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    } catch (e) { lenis = null; }
  }
  function goTo(target) {
    const el = typeof target === "string" ? $(target) : target;
    if (!el) return;
    const off = el.id === "inicio" ? 0 : -(parseInt(getComputedStyle(root).getPropertyValue("--header-h"), 10) || 70) + 4;
    if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.4 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + off, behavior: reduce ? "auto" : "smooth" });
  }
  function initAnchors() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      if (a.hasAttribute("data-wa") && HAS_WA) return;
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const t = $(id);
      if (!t) return;
      e.preventDefault();
      closeMenu();
      goTo(t);
    });
  }

  /* ---------------------------------------------------------------
     Menú móvil
     --------------------------------------------------------------- */
  const burger = $("#burger");
  const menu = $("#menu");
  function closeMenu() {
    if (!root.classList.contains("menu-open")) return;
    root.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Abrir menú");
    menu.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
  }
  function initMenu() {
    if (!burger || !menu) return;
    burger.addEventListener("click", () => {
      const open = !root.classList.contains("menu-open");
      if (!open) { closeMenu(); return; }
      root.classList.add("menu-open");
      burger.setAttribute("aria-expanded", "true");
      burger.setAttribute("aria-label", "Cerrar menú");
      menu.setAttribute("aria-hidden", "false");
      if (lenis) lenis.stop();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
    matchMedia("(min-width: 1080px)").addEventListener("change", (m) => { if (m.matches) closeMenu(); });
  }

  /* ---------------------------------------------------------------
     Clonar la máquina del hero (proceso y cinema)
     --------------------------------------------------------------- */
  function cloneMachine(targetSel, suffix) {
    const src = $("#heroMachine .machine__tilt");
    const dst = $(targetSel + " .machine__tilt");
    if (!src || !dst) return;
    let html = "";
    $$(".ml--base, .ml--body, .ml--door", src).forEach((n) => { html += n.outerHTML; });
    ["gBody", "gScan", "gSide", "clipBody", "clipScreen", "clipGlass", "gGlass"].forEach((id) => {
      html = html.split(`id="${id}"`).join(`id="${id}${suffix}"`).split(`url(#${id})`).join(`url(#${id}${suffix})`);
    });
    dst.innerHTML = html;
  }

  /* ---------------------------------------------------------------
     Hero: píldora de estado + estado de la máquina
     --------------------------------------------------------------- */
  function initPill() {
    const word = $("#pillWord"), state = $("#pillState"), machine = $("#heroMachine");
    if (!word || !state) return;
    const words = ["Tu lavadora", "Tu refrigerador", "Tu estufa", "Tu secadora"];
    const states = [["fail", "FALLA DETECTADA"], ["check", "REVISANDO"], ["ok", "EN MARCHA"]];
    let n = 0;
    const apply = () => {
      const wi = Math.floor(n / 3) % words.length, si = n % 3;
      if (si === 0) {
        word.textContent = words[wi];
        word.classList.remove("is-flip"); void word.offsetWidth; word.classList.add("is-flip");
      }
      state.dataset.s = states[si][0];
      state.querySelector("b").textContent = states[si][1];
      if (machine) machine.dataset.state = states[si][0];
    };
    if (reduce) {
      word.textContent = words[0]; state.dataset.s = "ok"; state.querySelector("b").textContent = "EN MARCHA";
      if (machine) machine.dataset.state = "ok";
      return;
    }
    apply();
    setInterval(() => { if (!document.hidden && heroVisible) { n = (n + 1) % 12; apply(); } }, 1070);
  }

  /* ---------------------------------------------------------------
     Hero: inclinación 3D de la máquina
     --------------------------------------------------------------- */
  let heroVisible = true;
  const tilt = { rx: 0, ry: 0 };
  const orient = { x: 0, y: 0, t: 0 };
  function initTilt() {
    const tiltEl = $("#heroMachine .machine__tilt");
    if (!tiltEl) return;
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || finePointer) return;
      orient.x = clamp(e.gamma / 30, -1, 1);
      orient.y = clamp(((e.beta || 45) - 45) / 30, -1, 1);
      orient.t = performance.now();
    }, { passive: true });
    frames.push((t) => {
      if (reduce || !heroVisible) return;
      let tx, ty;
      if (t - pointer.last < 2500 && finePointer) { tx = pointer.ny * -9; ty = pointer.nx * 9; }
      else if (t - orient.t < 2500) { tx = -orient.y * 9; ty = orient.x * 9; }
      else { ty = Math.sin(t / 2400) * 5; tx = Math.cos(t / 3100) * 3; }
      tilt.rx = lerp(tilt.rx, tx, 0.06);
      tilt.ry = lerp(tilt.ry, ty, 0.06);
      tiltEl.style.setProperty("--rx", tilt.rx.toFixed(2) + "deg");
      tiltEl.style.setProperty("--ry", tilt.ry.toFixed(2) + "deg");
    });
  }

  /* ---------------------------------------------------------------
     Hero: burbujas en canvas
     --------------------------------------------------------------- */
  function initBubbles() {
    const cv = $("#bubbles");
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext("2d");
    let w = 0, h = 0, dpr = 1;
    const items = [];
    const mk = (rand) => ({ x: Math.random() * w, y: rand ? Math.random() * h : h + 20, r: 2 + Math.random() * 8, s: 0.25 + Math.random() * 0.7, ph: Math.random() * 6.28, amp: 6 + Math.random() * 18, spark: Math.random() < 0.08, ox: 0, oy: 0 });
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 720 ? 28 : 55;
      while (items.length < n) items.push(mk(true));
      items.length = n;
    };
    const draw = (dtf, still) => {
      ctx.clearRect(0, 0, w, h);
      const r0 = cv.getBoundingClientRect();
      const px = pointer.x - r0.left, py = pointer.y - r0.top;
      items.forEach((b) => {
        if (!still) {
          b.y -= b.s * dtf;
          const bxp = b.x + Math.sin(b.y * 0.02 + b.ph) * b.amp;
          const dx = bxp + b.ox - px, dy = b.y + b.oy - py, d = Math.hypot(dx, dy);
          if (d < 90 && d > 0.1) { const f = (90 - d) / 90; b.ox += (dx / d) * f * 3; b.oy += (dy / d) * f * 3; }
          b.ox *= 0.92; b.oy *= 0.92;
          if (b.y < -20) Object.assign(b, mk(false));
        }
        const x = b.x + Math.sin(b.y * 0.02 + b.ph) * b.amp + b.ox, y = b.y + b.oy;
        ctx.beginPath();
        ctx.arc(x, y, b.r, 0, 6.283);
        if (b.spark) {
          ctx.fillStyle = "rgba(255,122,26,.85)"; ctx.shadowColor = "#FF7A1A"; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
        } else {
          ctx.strokeStyle = `rgba(79,216,242,${0.22 + b.r * 0.035})`; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.beginPath(); ctx.arc(x - b.r * 0.35, y - b.r * 0.35, Math.max(0.6, b.r * 0.18), 0, 6.283);
          ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fill();
        }
      });
    };
    size();
    window.addEventListener("resize", () => { size(); if (reduce) draw(0, true); });
    if (reduce) { draw(0, true); return; }
    let last = performance.now();
    frames.push((t) => {
      const dtf = Math.min(3, (t - last) / 16.67); last = t;
      if (!heroVisible) return;
      draw(dtf, false);
    });
  }

  /* ---------------------------------------------------------------
     Cursor personalizado
     --------------------------------------------------------------- */
  function initCursor() {
    if (!finePointer) return;
    const dot = $(".cursor-dot"), ring = $(".cursor-ring");
    if (!dot || !ring) return;
    let rx = 0, ry = 0;
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      root.classList.add("has-cursor");
      dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    }, { passive: true });
    document.addEventListener("pointerover", (e) => { ring.classList.toggle("is-big", !!e.target.closest("a, button, .opt, select, input, textarea")); });
    document.addEventListener("mouseleave", () => root.classList.remove("has-cursor"));
    frames.push(() => {
      rx = lerp(rx, pointer.x, 0.16); ry = lerp(ry, pointer.y, 0.16);
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
    });
  }

  /* ---------------------------------------------------------------
     Botones magnéticos y tilt de tarjetas (solo puntero fino)
     --------------------------------------------------------------- */
  function initPointerFx() {
    if (!finePointer || reduce) return;
    $$(".btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const x = clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1) * 8;
        const y = clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1) * 8;
        b.style.setProperty("--bx", x.toFixed(1) + "px"); b.style.setProperty("--by", y.toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", () => { b.style.setProperty("--bx", "0px"); b.style.setProperty("--by", "0px"); });
    });
    $$(".tilt").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", ((nx - 0.5) * 14).toFixed(2) + "deg");
        c.style.setProperty("--rx", ((0.5 - ny) * 14).toFixed(2) + "deg");
        c.style.setProperty("--mx", (nx * 100).toFixed(1) + "%"); c.style.setProperty("--my", (ny * 100).toFixed(1) + "%");
      });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------------------------------------------------------------
     Franjas cruzadas: la velocidad sigue al scroll
     --------------------------------------------------------------- */
  const ribbonAnims = [];
  let ribVel = 0, lastYv = 0;
  function initRibbons() {
    if (reduce) return;
    frames.push(() => {
      const y = scrollY;
      ribVel = lerp(ribVel, Math.abs(y - lastYv), 0.12); lastYv = y;
      if (!ribbonAnims.length) $$(".ribbon__track").forEach((t) => { const a = t.getAnimations()[0]; if (a) ribbonAnims.push(a); });
      const rate = 1 + Math.min(ribVel * 0.35, 9);
      ribbonAnims.forEach((a) => { a.playbackRate = rate; });
    });
  }

  /* ---------------------------------------------------------------
     Proceso fijo
     --------------------------------------------------------------- */
  const proceso = $("#proceso");
  let procStep = -1, sparksDone = false;
  function launchSparks() {
    const box = $("#pvSparks");
    if (!box || sparksDone) return;
    sparksDone = true;
    for (let i = 0; i < 16; i++) { const s = document.createElement("span"); s.className = "spark"; box.appendChild(s); }
    if (hasAnime() && !reduce) {
      anime({ targets: "#pvSparks .spark", translateX: () => anime.random(-110, 110), translateY: () => anime.random(-120, 40), scale: [{ value: 1.6, duration: 150 }, { value: 0, duration: 800 }], opacity: [{ value: 1, duration: 100 }, { value: 0, duration: 850 }], duration: 950, delay: anime.stagger(30), easing: "easeOutCubic" });
    }
  }
  function updateProceso() {
    if (!proceso) return;
    const r = proceso.getBoundingClientRect();
    const total = r.height - vh;
    const p = clamp(-r.top / total);
    proceso.style.setProperty("--p", p.toFixed(4));
    const step = Math.min(3, Math.floor(p * 4));
    const sp = clamp(p * 4 - step);
    proceso.style.setProperty("--sp", sp.toFixed(3));
    if (r.top < vh && r.bottom > 0) proceso.classList.add("is-live");
    if (step !== procStep) {
      procStep = step;
      proceso.dataset.step = String(step);
      const m = $("#procMachine");
      if (m) m.dataset.state = ["fail", "check", "check", "ok"][step];
      if (step === 3) launchSparks();
      $$(".seg", proceso).forEach((s, i) => { s.classList.toggle("is-done", i < step); s.classList.toggle("is-active", i === step); });
    }
  }

  /* ---------------------------------------------------------------
     Tarjetas apiladas (falla)
     --------------------------------------------------------------- */
  function updateFalla() {
    const cards = $$(".falla__card");
    cards.forEach((c, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const rc = c.getBoundingClientRect(), rn = next.getBoundingClientRect();
      const H = rc.height || 400;
      const cover = clamp(1 - (rn.top - rc.top - 20) / (H * 0.9));
      c.style.setProperty("--cover", reduce ? "0" : cover.toFixed(3));
    });
  }

  /* ---------------------------------------------------------------
     Cinema
     --------------------------------------------------------------- */
  const cine = $("#cine");
  let cineWords = [];
  function initCine() {
    if (!cine) return;
    const title = $("[data-cine-words]", cine);
    if (title) { splitWords(title); cineWords = $$(".w", title); }
    const img = $("#cineImg");
    if (img) img.addEventListener("error", () => img.remove());
    if (reduce) { cine.style.setProperty("--cp", "1"); cineWords.forEach((w) => { w.style.opacity = 1; }); }
  }
  function updateCine() {
    if (!cine || reduce) return;
    const r = cine.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const p = clamp(-r.top / (r.height - vh));
    const cp = clamp(p / 0.7);
    const eased = cp * cp * (3 - 2 * cp);
    cine.style.setProperty("--cp", eased.toFixed(4));
    const tp = clamp((p - 0.45) / 0.4);
    const n = cineWords.length;
    cineWords.forEach((w, i) => {
      const o = clamp(tp * (n + 2) - i);
      w.style.opacity = o.toFixed(2);
      w.style.transform = `translateY(${((1 - o) * 0.5).toFixed(2)}em)`;
    });
    const cta = $(".cine__cta", cine);
    if (cta) cta.classList.toggle("is-on", p > 0.85);
  }

  /* ---------------------------------------------------------------
     Anillo 3D de promesas
     --------------------------------------------------------------- */
  const ringWrap = $("#ringWrap"), ring = $("#ring");
  let ringAngle = 0, ringProg = 0, ringVisible = false, ringHover = false;
  function initRing() {
    if (!ring || reduce) return;
    root.classList.add("ring-3d");
    const cards = $$(".ring__card", ring);
    ["pointerenter", "focusin"].forEach((ev) => ringWrap.addEventListener(ev, () => { ringHover = true; }));
    ["pointerleave", "focusout"].forEach((ev) => ringWrap.addEventListener(ev, () => { ringHover = false; }));
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { ringVisible = es[0].isIntersecting; }, { rootMargin: "100px" }).observe(ringWrap);
    else ringVisible = true;
    frames.push(() => {
      if (!ringVisible) return;
      if (!ringHover) ringAngle += 0.06;
      const ry = ringAngle + ringProg * 160;
      ring.style.setProperty("--ry", ry.toFixed(2));
      cards.forEach((c, i) => {
        const a = ((i * 72 + ry) * Math.PI) / 180;
        const k = (Math.cos(a) + 1) / 2;
        c.style.opacity = (0.35 + 0.65 * k).toFixed(2);
      });
    });
  }

  /* ---------------------------------------------------------------
     Reloj de atención + arco con el scroll
     --------------------------------------------------------------- */
  function updateClockLive() {
    const needle = $("#clockNeedle"), live = $("#clockLive"), txt = $("#clockText");
    if (!needle || !live) return;
    let h = 12, m = 0;
    try {
      const parts = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
      h = parseInt(parts.find((p) => p.type === "hour").value, 10) % 24;
      m = parseInt(parts.find((p) => p.type === "minute").value, 10);
    } catch (e) { const d = new Date(); h = d.getHours(); m = d.getMinutes(); }
    needle.style.transform = `rotate(${(((h + m / 60) / 24) * 360).toFixed(1)}deg)`;
    const open = h >= 7 && h < 20;
    live.dataset.s = open ? "open" : "closed";
    txt.textContent = open ? "Estamos atendiendo ahora" : "Fuera de horario: escríbenos y te respondemos al abrir";
  }
  function updateClockArc() {
    const arc = $("#clockArc"), sec = $("#cobertura");
    if (!arc || !sec || reduce) return;
    const r = sec.getBoundingClientRect();
    const p = clamp((vh - r.top) / (vh * 0.9 + r.height * 0.3));
    arc.style.strokeDashoffset = (54.17 * (1 - p)).toFixed(2);
  }

  /* ---------------------------------------------------------------
     Selector «Arma tu mensaje»
     --------------------------------------------------------------- */
  function initSelector() {
    const eqBox = $("#selEq");
    if (!eqBox) return;
    const symBox = $("#selSym"), symWrap = $("#selSymWrap"), zoneBox = $("#selZone");
    const free = $("#selFree"), freeTxt = $("#selFreeTxt"), gas = $("#selGas");
    const colonia = $("#selColonia"), bubble = $("#selBubble"), send = $("#selSend");
    const SYM = {
      lavadora: ["No enciende", "No desagua", "No centrifuga", "Hace mucho ruido", "Tira agua"],
      secadora: ["No calienta", "No gira", "Hace ruido", "No enciende"],
      refrigerador: ["No enfría", "Hace ruido", "Tira agua", "Se congela de más", "No enciende"],
      estufa: ["No prende un quemador", "El horno no calienta", "La flama es irregular"],
      lavavajillas: ["No lava bien", "No desagua", "Tira agua", "No enciende"],
      otro: []
    };
    const FEM = { lavadora: true, secadora: true, estufa: true };
    const st = { eq: "", sym: "", zone: "" };
    let typeRaf = 0, shown = "";

    const typeInto = (text) => {
      if (text === shown) return;
      shown = text;
      cancelAnimationFrame(typeRaf);
      if (reduce) { bubble.textContent = text; return; }
      const t0 = performance.now(), dur = Math.min(600, text.length * 14);
      const step = (t) => {
        const k = clamp((t - t0) / dur);
        bubble.textContent = text.slice(0, Math.ceil(k * text.length));
        if (k < 1) typeRaf = requestAnimationFrame(step);
      };
      typeRaf = requestAnimationFrame(step);
    };
    const build = () => {
      if (!st.eq) return "";
      const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
      let t;
      const txtFree = (freeTxt.value || "").trim();
      if (st.eq === "otro") {
        const f = st.sym === "No sé qué tiene" || !txtFree ? (st.sym ? "no sé qué tiene" : "") : txtFree;
        t = f ? `Hola, tengo un equipo de línea blanca con esta falla: ${f}.` : "Hola, tengo un equipo de línea blanca con una falla.";
      } else {
        const name = `mi ${st.eq}`;
        if (!st.sym) t = `Hola, ${name} presenta una falla.`;
        else if (st.sym === "No sé qué tiene") t = `Hola, ${name} tiene una falla, pero no sé qué es.`;
        else t = `Hola, ${name} presenta esta falla: ${lower(st.sym)}.`;
      }
      const col = (colonia.value || "").trim();
      if (st.zone) t += ` Estoy en ${st.zone}${col ? ` (${col})` : ""}.`;
      else if (col) t += ` Estoy en ${col}.`;
      const pron = st.eq === "otro" ? "revisarlo" : FEM[st.eq] ? "revisarla" : "revisarlo";
      return t + ` ¿Pueden ${pron}?`;
    };
    const update = () => {
      const msg = build();
      if (msg) typeInto(msg);
      const hasSym = st.eq === "otro" ? (st.sym || (freeTxt.value || "").trim().length > 2) : st.sym;
      const ok = !!(st.eq && hasSym);
      send.setAttribute("aria-disabled", ok ? "false" : "true");
      if (ok && HAS_WA) { send.href = waLink(msg); send.target = "_blank"; send.rel = "noopener noreferrer"; }
      else send.removeAttribute("href");
      send.title = ok ? "" : "Elige tu equipo y qué le pasa";
    };
    const pick = (box, btn) => {
      $$(".opt", box).forEach((b) => b.setAttribute("aria-checked", b === btn ? "true" : "false"));
    };
    const renderSyms = () => {
      symBox.innerHTML = "";
      const list = (SYM[st.eq] || []).concat(["No sé qué tiene"]);
      list.forEach((s) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "opt"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.textContent = s;
        symBox.appendChild(b);
      });
    };
    eqBox.addEventListener("click", (e) => {
      const b = e.target.closest(".opt"); if (!b) return;
      st.eq = b.dataset.v; st.sym = "";
      pick(eqBox, b); renderSyms();
      free.hidden = st.eq !== "otro";
      gas.hidden = st.eq !== "estufa";
      symWrap.classList.add("is-open");
      update();
    });
    symBox.addEventListener("click", (e) => {
      const b = e.target.closest(".opt"); if (!b) return;
      st.sym = b.textContent; pick(symBox, b); update();
    });
    zoneBox.addEventListener("click", (e) => {
      const b = e.target.closest(".opt"); if (!b) return;
      st.zone = b.dataset.v; pick(zoneBox, b); update();
    });
    [colonia, freeTxt].forEach((el) => el.addEventListener("input", update));
    send.addEventListener("click", (e) => { if (send.getAttribute("aria-disabled") === "true") e.preventDefault(); });
    update();
  }

  /* ---------------------------------------------------------------
     FAQ (acordeón)
     --------------------------------------------------------------- */
  function initFaq() {
    const items = $$(".acc__item");
    items.forEach((it) => {
      const btn = $(".acc__btn", it), panel = $(".acc__panel", it);
      if (!it.classList.contains("is-open")) panel.hidden = true;
      btn.addEventListener("click", () => {
        const open = !it.classList.contains("is-open");
        if (open) {
          panel.hidden = false;
          requestAnimationFrame(() => requestAnimationFrame(() => it.classList.add("is-open")));
        } else {
          it.classList.remove("is-open");
          setTimeout(() => { if (!it.classList.contains("is-open")) panel.hidden = true; }, 480);
        }
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  /* ---------------------------------------------------------------
     Formulario de contacto → WhatsApp
     --------------------------------------------------------------- */
  function initForm() {
    const form = $("#leadForm");
    if (!form || !HAS_WA) return;
    const fields = $$(".field", form);
    const msgFor = (input) => {
      const v = input.value.trim();
      if (!v) return input.tagName === "SELECT" ? "Elige una opción." : "Este campo es necesario.";
      const min = parseInt(input.getAttribute("minlength") || "0", 10);
      if (min && v.length < min) return `Escribe al menos ${min} caracteres.`;
      return "";
    };
    const validate = (field, show = true) => {
      const input = $("input, select, textarea", field);
      const err = $(".field__err", field);
      const m = msgFor(input);
      if (show) {
        field.classList.toggle("is-invalid", !!m);
        field.classList.toggle("is-valid", !m);
        err.textContent = m;
      }
      return !m;
    };
    fields.forEach((f) => {
      const input = $("input, select, textarea", f);
      ["input", "change"].forEach((ev) => input.addEventListener(ev, () => { if (f.classList.contains("is-invalid") || f.classList.contains("is-valid")) validate(f); }));
      input.addEventListener("blur", () => { if (input.value.trim()) validate(f); });
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let first = null;
      fields.forEach((f) => { if (!validate(f) && !first) first = f; });
      if (first) { $("input, select, textarea", first).focus(); return; }
      const v = (n) => form.elements[n].value.trim();
      const texto = `Hola, soy ${v("nombre")}. Mi ${v("equipo").toLowerCase()} falla: ${v("falla")}. Estoy en ${v("colonia")}, ${v("zona")}.`;
      const btn = $("#leadBtn");
      btn.classList.add("is-done");
      const w = window.open(waLink(texto), "_blank");
      if (w) { try { w.opener = null; } catch (er) { /* nada */ } } else { location.href = waLink(texto); }
      setTimeout(() => { btn.classList.remove("is-done"); }, 3500);
    });
  }

  /* ---------------------------------------------------------------
     Pie, volver arriba, indicador de capítulos, cabecera
     --------------------------------------------------------------- */
  let lastY = 0;
  function updateGlobal() {
    const y = scrollY;
    const max = Math.max(1, root.scrollHeight - vh);
    const pr = clamp(y / max);
    root.style.setProperty("--scroll", pr.toFixed(4));
    const arc = $("#toTopArc");
    if (arc) arc.style.strokeDashoffset = (100 - pr * 100).toFixed(1);
    const hdr = $("#header");
    if (hdr) {
      hdr.classList.toggle("is-glass", y > 40);
      if (!root.classList.contains("menu-open")) {
        if (y > 200 && y > lastY + 2) hdr.classList.add("is-hidden");
        else if (y < lastY - 2 || y <= 200) hdr.classList.remove("is-hidden");
      }
    }
    lastY = y;
    const hero = $(".hero");
    if (hero) hero.style.setProperty("--hero-p", clamp(y / vh).toFixed(3));
    const foot = $(".footer");
    if (foot) {
      const r = foot.getBoundingClientRect();
      foot.style.setProperty("--foot-p", clamp((vh - r.top) / (r.height * 0.9)).toFixed(3));
    }
    if (ringWrap) {
      const r = ringWrap.getBoundingClientRect();
      ringProg = clamp((vh - r.top) / (vh + r.height));
    }
    // Capítulo activo
    let active = null;
    $$("[data-chapter]").forEach((s) => { if (s.getBoundingClientRect().top <= vh * 0.4) active = s.id; });
    $$(".dots a").forEach((a) => a.classList.toggle("is-active", a.dataset.dot === active));
  }

  /* ---------------------------------------------------------------
     Etiqueta del botón flotante
     --------------------------------------------------------------- */
  function showWaTip() {
    const tip = $("#waTip"), x = $("#waTipX");
    if (!tip || !HAS_WA) return;
    if (matchMedia("(max-width: 719px)").matches && sessionStorage.getItem("lbTip")) return;
    try { sessionStorage.setItem("lbTip", "1"); } catch (e) { /* nada */ }
    tip.classList.add("is-on");
    const hide = () => tip.classList.remove("is-on");
    if (x) x.addEventListener("click", hide);
    setTimeout(hide, 7000);
  }

  /* ---------------------------------------------------------------
     Bucle central único (rAF)
     --------------------------------------------------------------- */
  const frames = [];
  let prevY = -1;
  function loop(t) {
    if (lenis) lenis.raf(t);
    if (!document.hidden) {
      const y = scrollY;
      if (dirty || y !== prevY) {
        prevY = y; dirty = false;
        updateGlobal(); updateFalla(); updateProceso(); updateCine(); updateClockArc(); revealGeo();
      }
      frames.forEach((f) => f(t));
    }
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------
     Arranque
     --------------------------------------------------------------- */
  function init() {
    wireWhatsApp();
    initLenis();
    cloneMachine("#procMachine", "-p");
    cloneMachine("#cineMachine", "-c");
    initReveal();
    initCine();
    initRing();
    initPill();
    initTilt();
    initBubbles();
    initCursor();
    initPointerFx();
    initRibbons();
    initSelector();
    initFaq();
    initForm();
    initMenu();
    initAnchors();
    updateClockLive();
    setInterval(updateClockLive, 30000);

    const yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();
    const toTop = $("#toTop"); if (toTop) toTop.addEventListener("click", () => { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
    const arch = $("#archImg"); if (arch) arch.addEventListener("error", () => arch.remove());

    window.addEventListener("pointermove", (e) => {
      pointer.x = e.clientX; pointer.y = e.clientY;
      pointer.nx = (e.clientX / innerWidth - 0.5) * 2; pointer.ny = (e.clientY / innerHeight - 0.5) * 2;
      pointer.last = performance.now();
    }, { passive: true });
    window.addEventListener("resize", () => { vh = innerHeight; dirty = true; requestAnimationFrame(revealGeo); });
    window.addEventListener("load", () => { dirty = true; setTimeout(revealGeo, 2000); });
    window.addEventListener("scroll", () => { dirty = true; }, { passive: true });

    const hero = $(".hero");
    if (hero && "IntersectionObserver" in window) new IntersectionObserver((es) => { heroVisible = es[0].isIntersecting; }, { rootMargin: "80px" }).observe(hero);

    requestAnimationFrame(loop);
    runLoader();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
