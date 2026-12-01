// Hero animado:
//   1. load  : solo el logo, que se dibuja (animación SVG, una vez)
//   2. float : los discos con cosas clave del proyecto salen del logo y se reparten (física: heroDiscs.ts)
//   3. done  : quedan flotando, chocando y se pueden arrastrar
//   Al hacer scroll (sección fija durante un tramo corto) el progreso --p (0..1) las dispersa y revela
//   el hero final: logo, "Synapxix" y una frase.
// El script en línea de Hero.astro activa data-fx/data-intro antes del primer pintado. Sin JS o con
// "reducir movimiento" no se activa nada y se ve el hero final. No se intercepta la rueda del mouse.

// El logo SVG se dibuja en ~4,4 s; justo después los discos salen de él.
const LANZAR_MS = 4500;
const FIN_MS = 5800;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

import { initDiscs } from "./heroDiscs";

export function initHeroFx(): void {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  const stage = hero?.querySelector<HTMLElement>(".hero__stage") ?? null;
  if (!hero || !stage || hero.dataset.fx !== "on") return; // modo estático
  hero.dataset.started = "1";
  const discs = initDiscs(hero, stage);

  const ac = new AbortController();
  const opt = { signal: ac.signal };
  const timers: number[] = [];
  let raf = 0;

  // ---- progreso del scroll -> --p (un único requestAnimationFrame, solo mientras se hace scroll) ----
  const actualizar = () => {
    raf = 0;
    const recorrido = Math.max(1, hero.offsetHeight - stage.clientHeight);
    // el último 20% del tramo mantiene el hero final fijo, para que se lea
    const p = clamp(-hero.getBoundingClientRect().top / (recorrido * 0.8), 0, 1);
    hero.style.setProperty("--p", p.toFixed(4));
    discs.setProgress(p);
  };
  const pedir = () => { if (!raf) raf = requestAnimationFrame(actualizar); };
  window.addEventListener("scroll", pedir, { ...opt, passive: true });
  window.addEventListener("resize", pedir, opt);
  actualizar();

  // ---- pausa la flotación fuera de pantalla ----
  const io = new IntersectionObserver((e) => { hero.dataset.vis = e[0]?.isIntersecting ? "1" : "0"; discs.wake(); });
  io.observe(hero);

  // ---- secuencia de entrada ----
  const saltar = () => {
    timers.forEach((t) => window.clearTimeout(t));
    timers.length = 0;
    hero.dataset.skip = "1"; // logo en su estado final, sin esperar la animación
    hero.dataset.intro = "done";
    discs.launch(true);
  };

  if (hero.dataset.intro !== "load" || window.scrollY > 120) {
    saltar(); // con #ancla o página abierta ya desplazada: sin intro
  } else {
    timers.push(window.setTimeout(() => { hero.dataset.intro = "float"; discs.launch(false); }, LANZAR_MS));
    timers.push(window.setTimeout(() => { hero.dataset.intro = "done"; }, FIN_MS));
    // Quien empieza a hacer scroll o toca algo no espera
    const interrumpir = () => { if (hero.dataset.intro !== "done" && hero.dataset.intro !== "float") saltar(); };
    window.addEventListener("wheel", interrumpir, { ...opt, passive: true });
    window.addEventListener("touchstart", interrumpir, { ...opt, passive: true });
    window.addEventListener("keydown", interrumpir, opt);
  }

  // ---- limpieza ----
  window.addEventListener("pagehide", () => {
    ac.abort();
    io.disconnect();
    discs.destroy();
    timers.forEach((t) => window.clearTimeout(t));
    cancelAnimationFrame(raf);
  }, { once: true });
}
