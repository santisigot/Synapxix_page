// Banda de frases: las filas se aceleran con la velocidad del scroll (y se frenan solas), y se pausan fuera de pantalla.
// Usa la velocidad de reproducción (playbackRate) de las animaciones CSS: no hay bucle propio salvo mientras se hace scroll.
// Con "reducir movimiento" no hay animación y no se hace nada.

export function initMarquee(): void {
  const band = document.querySelector<HTMLElement>("[data-marquee]");
  if (!band || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const filas = [...band.querySelectorAll<HTMLElement>(".marquee__track")];
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  let raf = 0, lastY = window.scrollY, lastT = performance.now(), rate = 1;

  const aplicar = (v: number) => {
    rate = v;
    for (const f of filas) for (const a of f.getAnimations()) if ((a as CSSAnimation).animationName === "desplazar") a.playbackRate = v;
  };
  const bucle = (now: number) => {
    raf = 0;
    const dt = Math.max(1, now - lastT);
    const vel = Math.abs(window.scrollY - lastY) / dt; // px/ms
    lastY = window.scrollY; lastT = now;
    const objetivo = 1 + Math.min(vel * 1.6, 5);
    // sube rápido y baja despacio, para que se sienta como inercia
    aplicar(rate + (objetivo - rate) * (objetivo > rate ? 0.35 : 0.05));
    if (Math.abs(rate - 1) > 0.02 || vel > 0.01) raf = requestAnimationFrame(bucle);
    else aplicar(1);
  };
  const pedir = () => { if (!raf) { lastY = window.scrollY; lastT = performance.now(); raf = requestAnimationFrame(bucle); } };
  window.addEventListener("scroll", pedir, { ...opt, passive: true });

  const io = new IntersectionObserver((e) => { band.dataset.vis = e[0]?.isIntersecting ? "1" : "0"; });
  io.observe(band);

  window.addEventListener("pagehide", () => { ac.abort(); io.disconnect(); cancelAnimationFrame(raf); }, { once: true });
}
