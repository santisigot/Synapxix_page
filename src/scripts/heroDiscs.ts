// Discos del hero: física 2D en el DOM (cuerpos circulares). Flotan sin gravedad, chocan entre sí, rebotan contra los
// bordes y contra el logo, se arrastran y se lanzan, y se pueden mover con el teclado. Colores planos, sin degradados.
//
//  - Salen del logo (launch) cuando termina de dibujarse.
//  - Arrastrar: el disco sigue al puntero (cinemático, barridos de <=6 px para no atravesar a otros) y al soltar sale lanzado.
//  - Click (poco movimiento y <250 ms): empujón. Teclado: flechas eligen, barra espaciadora / Enter impulsa.
//  - Se pausa fuera de pantalla, con la pestaña oculta o cuando el scroll ya los dispersó.

type Body = {
  el: HTMLElement;
  title: string;
  r0: number; r: number;
  tx: number; ty: number; // objetivo (fracción 0..1 de la pantalla)
  mobile: boolean;
  x: number; y: number; vx: number; vy: number;
  age: number; delay: number; live: boolean; drag: boolean;
};

const MAX_SPEED = 1800;
const REST = 0.85;      // restitución
const MIN_SPEED = 18;   // flotación mínima (px/s)
const PUFF_SPEED = 500; // choque que levanta un aro
const MAX_PUFFS = 12;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function initDiscs(hero: HTMLElement, stage: HTMLElement) {
  const root = hero.querySelector<HTMLElement>(".hero__discs");
  const liveText = hero.querySelector<HTMLElement>("[data-live-text]");
  if (!root) return { launch() {}, setProgress() {}, wake() {}, destroy() {} };

  const ac = new AbortController();
  const opt = { signal: ac.signal };
  const mq = window.matchMedia("(max-width: 800px)");

  const all: Body[] = [...root.querySelectorAll<HTMLElement>(".disc")].map((el) => ({
    el,
    title: el.getAttribute("aria-label") ?? "",
    r0: Number(el.dataset.rad), r: 40,
    tx: Number(el.dataset.x) / 100, ty: Number(el.dataset.y) / 100,
    mobile: el.dataset.mx !== undefined,
    x: 0, y: 0, vx: 0, vy: 0, age: 0, delay: 0, live: false, drag: false,
  }));
  all.forEach((b) => {
    if (b.mobile) { b.tx = Number(b.el.dataset.mx) / 100; b.ty = Number(b.el.dataset.my) / 100; }
  });
  // las posiciones de móvil viven en mx/my; las de escritorio en x/y
  const desk = all.map((b) => ({ x: Number(b.el.dataset.x) / 100, y: Number(b.el.dataset.y) / 100 }));

  let bodies: Body[] = [];
  let W = 0, H = 0, cx = 0, cy = 0, R = 0;
  const TOP = 76; // deja libre la barra de navegación
  let p = 0, launched = false, raf = 0, last = 0, z = 1, sel = -1, puffs = 0;

  // ---------- medidas ----------
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    cx = W / 2; cy = H / 2;
    const logo = hero.querySelector<HTMLElement>(".hero__logo");
    R = (logo ? logo.offsetWidth : 150) / 2 * 0.92;
    const mobile = mq.matches;
    const s = mobile ? clamp(W / 500, 0.6, 0.9) : clamp(Math.min(W / 1280, H / 800), 0.55, 1.1);
    bodies = all.filter((b) => !mobile || b.mobile);
    for (const b of all) {
      const on = bodies.includes(b);
      b.el.style.display = on ? "" : "none";
      b.r = b.r0 * s;
      b.el.style.width = b.el.style.height = `${(b.r * 2).toFixed(1)}px`;
      b.el.style.setProperty("--d", (b.r * 2).toFixed(1));
      if (on && b.live) { b.x = clamp(b.x, b.r, W - b.r); b.y = clamp(b.y, TOP + b.r, H - b.r); }
    }
  }
  function target(b: Body) {
    const t = mq.matches ? { x: b.tx, y: b.ty } : desk[all.indexOf(b)];
    return { x: clamp(t.x * W, b.r, W - b.r), y: clamp(t.y * H, TOP + b.r, H - b.r) };
  }

  // ---------- lanzamiento: salen del logo y se reparten ----------
  function launch(fast: boolean) {
    if (launched) return;
    launched = true;
    measure();
    bodies.forEach((b, i) => {
      const t = target(b);
      b.x = cx; b.y = cy; b.age = 0; b.live = true;
      b.delay = (fast ? 0.02 : 0.07) * i;
      const c = 3.0;
      b.vx = (t.x - cx) * c * 0.85;
      b.vy = (t.y - cy) * c * 0.85;
      b.el.style.opacity = "0";
    });
    hero.dataset.live = "1";
    wake();
  }

  // ---------- física ----------
  function puff(x: number, y: number) {
    if (puffs >= MAX_PUFFS) return;
    puffs++;
    const e = document.createElement("div");
    e.className = "puff";
    root!.appendChild(e);
    const a = e.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(0.3)`, opacity: 0.85 }, { transform: `translate(${x}px, ${y}px) scale(1.8)`, opacity: 0 }],
      { duration: 420, easing: "ease-out" },
    );
    a.onfinish = a.oncancel = () => { e.remove(); puffs--; };
  }

  const mass = (b: Body) => (b.r / 50) ** 3;
  function collide(a: Body, b: Body) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const min = a.r + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min) return;
    const d = Math.sqrt(d2) || 0.001;
    const nx = dx / d, ny = dy / d;
    const ia = a.drag ? 0 : 1 / mass(a), ib = b.drag ? 0 : 1 / mass(b);
    const tot = ia + ib;
    if (!tot) return;
    const over = min - d;
    a.x -= nx * over * (ia / tot); a.y -= ny * over * (ia / tot);
    b.x += nx * over * (ib / tot); b.y += ny * over * (ib / tot);
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv >= 0) return;
    const j = (-(1 + REST) * rv) / tot;
    a.vx -= j * ia * nx; a.vy -= j * ia * ny;
    b.vx += j * ib * nx; b.vy += j * ib * ny;
    if (-rv >= PUFF_SPEED) puff(a.x + nx * a.r, a.y + ny * a.r);
  }
  function walls(b: Body) {
    if (b.x < b.r) { b.x = b.r; if (b.vx < 0 && !b.drag) b.vx = -b.vx * REST; }
    if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0 && !b.drag) b.vx = -b.vx * REST; }
    if (b.y < TOP + b.r) { b.y = TOP + b.r; if (b.vy < 0 && !b.drag) b.vy = -b.vy * REST; }
    if (b.y > H - b.r) { b.y = H - b.r; if (b.vy > 0 && !b.drag) b.vy = -b.vy * REST; }
  }
  function logoHit(b: Body) {
    const dx = b.x - cx, dy = b.y - cy;
    const min = R + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min) return;
    const d = Math.sqrt(d2) || 0.001;
    const nx = dx / d, ny = dy / d;
    b.x = cx + nx * min; b.y = cy + ny * min;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= (1 + REST) * vn * nx; b.vy -= (1 + REST) * vn * ny; if (-vn >= PUFF_SPEED) puff(cx + nx * R, cy + ny * R); }
  }

  function step(dt: number) {
    for (const b of bodies) {
      if (!b.live) continue;
      b.age += dt;
      const t = b.age - b.delay;
      if (t < 0) continue;
      if (!b.drag) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        const drag = 0.15 + 3 * Math.max(0, 1 - t);
        const k = Math.exp(-drag * dt);
        b.vx *= k; b.vy *= k;
        const sp = Math.hypot(b.vx, b.vy);
        if (t > 1.2 && sp < MIN_SPEED) {
          if (sp < 1) { const a = Math.random() * 6.283; b.vx = Math.cos(a) * MIN_SPEED; b.vy = Math.sin(a) * MIN_SPEED; }
          else { const g = 1 + 1.5 * dt * (MIN_SPEED / sp - 1); b.vx *= g; b.vy *= g; }
        }
      }
    }
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (!a.live || a.age - a.delay < 0.45) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          if (!b.live || b.age - b.delay < 0.45) continue;
          collide(a, b);
        }
      }
    }
    for (const b of bodies) {
      if (!b.live || b.age - b.delay < 0) continue;
      walls(b);
      if (b.age - b.delay > 0.3 && p < 0.5) logoHit(b);
    }
  }

  function render() {
    for (const b of bodies) {
      if (!b.live) continue;
      const t = b.age - b.delay;
      if (t < 0) continue;
      if (b.el.style.opacity !== "1") b.el.style.opacity = "1";
      const s = t < 0.45 ? 0.25 + 0.75 * (1 - (1 - t / 0.45) ** 3) : 1;
      b.el.style.transform = `translate(${(b.x - b.r).toFixed(2)}px, ${(b.y - b.r).toFixed(2)}px)${s < 1 ? ` scale(${s.toFixed(3)})` : ""}`;
    }
  }

  // ---------- bucle (solo corre cuando se ve) ----------
  const inView = () => hero.dataset.vis !== "0";
  const should = () => launched && !document.hidden && inView() && p < 0.92;
  function frame(now: number) {
    raf = 0;
    if (!should()) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    step(dt);
    render();
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && should()) { last = 0; raf = requestAnimationFrame(frame); } }
  document.addEventListener("visibilitychange", wake, opt);

  // ---------- arrastrar / lanzar / click ----------
  const toStage = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function kick(b: Body, fromX: number, fromY: number) {
    let dx = b.x - fromX, dy = b.y - fromY;
    let d = Math.hypot(dx, dy);
    if (d < 2) { const a = Math.random() * 6.283; dx = Math.cos(a); dy = Math.sin(a); d = 1; }
    b.vx += (dx / d) * 420; b.vy += (dy / d) * 420;
    wake();
  }

  for (const b of all) {
    let id = -1, ox = 0, oy = 0, t0 = 0, lastT = 0, moved = 0, sx = 0, sy = 0;
    const release = (throwIt: boolean, e?: PointerEvent) => {
      if (id === -1) return;
      try { b.el.releasePointerCapture(id); } catch { /* ya liberado */ }
      id = -1;
      b.drag = false;
      b.el.classList.remove("is-drag");
      const now = performance.now();
      if (!throwIt) { b.vx = b.vy = 0; return; }
      if (moved < 6 && now - t0 < 250 && e) { b.vx = b.vy = 0; const q = toStage(e); kick(b, q.x, q.y); return; }
      if (now - lastT > 80) { b.vx *= 0.2; b.vy *= 0.2; } // soltó quieto: no lanza
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
      wake();
    };
    b.el.addEventListener("pointerdown", (e) => {
      if (!b.live || e.button > 0 || id !== -1 || !hero.dataset.live) return;
      const q = toStage(e);
      id = e.pointerId; ox = b.x - q.x; oy = b.y - q.y; sx = q.x; sy = q.y;
      t0 = lastT = performance.now(); moved = 0;
      b.drag = true; b.vx = b.vy = 0;
      b.el.classList.add("is-drag");
      b.el.style.zIndex = String(++z);
      try { b.el.setPointerCapture(id); } catch { /* el puntero ya no está activo */ }
      wake();
    }, opt);
    b.el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const q = toStage(e);
      const now = performance.now();
      const dt = Math.max(0.004, (now - lastT) / 1000);
      const nx = clamp(q.x + ox, b.r, W - b.r), ny = clamp(q.y + oy, TOP + b.r, H - b.r);
      const dx = nx - b.x, dy = ny - b.y;
      moved = Math.max(moved, Math.hypot(q.x - sx, q.y - sy));
      // barridos de <= 6 px: el disco arrastrado empuja a los demás sin atravesarlos
      const n = clamp(Math.ceil(Math.hypot(dx, dy) / 6), 1, 12);
      const ix = b.x, iy = b.y;
      b.vx = (dx / dt) * 0.5 + b.vx * 0.5; b.vy = (dy / dt) * 0.5 + b.vy * 0.5;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
      for (let k = 1; k <= n; k++) {
        b.x = ix + (dx * k) / n; b.y = iy + (dy * k) / n;
        for (const o of bodies) if (o !== b && o.live && o.age - o.delay > 0.45) collide(b, o);
        logoHit(b);
      }
      lastT = now;
      wake();
    }, opt);
    b.el.addEventListener("pointerup", (e) => { if (e.pointerId === id) release(true, e); }, opt);
    b.el.addEventListener("pointercancel", () => release(false), opt);
    b.el.addEventListener("lostpointercapture", () => release(false), opt);
    (b as Body & { release?: () => void }).release = () => release(false);
  }

  // ---------- teclado ----------
  function select(i: number) {
    const live = bodies.filter((b) => b.live);
    if (!live.length) return;
    sel = (i + live.length) % live.length;
    all.forEach((b) => b.el.classList.remove("is-sel"));
    live[sel].el.classList.add("is-sel");
    if (liveText) liveText.textContent = live[sel].title;
  }
  root.addEventListener("focus", () => { if (sel < 0) select(0); }, opt);
  root.addEventListener("blur", () => { all.forEach((b) => b.el.classList.remove("is-sel")); if (liveText) liveText.textContent = ""; sel = -1; }, opt);
  root.addEventListener("keydown", (e) => {
    if (!hero.dataset.live) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); select(sel + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); select(sel - 1); }
    else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const b = bodies.filter((x) => x.live)[sel];
      if (b) { const a = Math.random() * 6.283; kick(b, b.x - Math.cos(a), b.y - Math.sin(a)); }
    }
  }, opt);

  // ---------- redimensionar ----------
  let rz = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => { measure(); if (launched) { render(); wake(); } });
  }, opt);
  measure();

  return {
    launch,
    wake,
    setProgress(v: number) {
      p = v;
      if (p > 0.5 && hero.dataset.live) {
        delete hero.dataset.live;
        for (const b of all) (b as Body & { release?: () => void }).release?.();
      } else if (p <= 0.5 && launched && !hero.dataset.live) hero.dataset.live = "1";
      wake();
    },
    destroy() {
      ac.abort();
      cancelAnimationFrame(raf); cancelAnimationFrame(rz);
      for (const b of all) (b as Body & { release?: () => void }).release?.();
    },
  };
}
