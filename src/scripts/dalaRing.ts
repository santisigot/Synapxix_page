// D.A.L.A. como ciclo: el scroll (sección fija durante un tramo) hace avanzar un punto por el anillo de 6 pasos.
//  - --q (0..1) = progreso; el paso activo es floor(q * 6). Los pasos anteriores quedan "registrados" (is-done).
//  - El panel cuenta el paso activo; los nodos y la lista de abajo también se pueden pulsar / activar con Enter o Espacio
//    para saltar a ese paso (se desplaza la página hasta ahí).
//  - No se intercepta la rueda del mouse. Sin JS o con "reducir movimiento" queda la lista de pasos (respaldo).

const N = 6;
const HOLD = 0.88; // el último 12% del tramo mantiene el ciclo completo
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function initDalaRing(): void {
  const sec = document.querySelector<HTMLElement>("[data-dala]");
  if (!sec || sec.dataset.ring !== "on") return;
  const stage = sec.querySelector<HTMLElement>(".dala__stage");
  const steps = [...sec.querySelectorAll<HTMLElement>(".dala__step")];
  const trail = [...sec.querySelectorAll<HTMLElement>("[data-trail]")];
  const panel = sec.querySelector<HTMLElement>(".dala__panel");
  const kicker = sec.querySelector<HTMLElement>("[data-kicker]");
  const pname = sec.querySelector<HTMLElement>("[data-pname]");
  const ptext = sec.querySelector<HTMLElement>("[data-ptext]");
  const core = sec.querySelector<HTMLElement>("[data-corestep]");
  if (!stage || steps.length !== N || !panel || !kicker || !pname || !ptext) return;
  sec.dataset.started = "1";

  const ac = new AbortController();
  const opt = { signal: ac.signal };
  let raf = 0, activo = -1, swap = 0;

  const pad = (i: number) => String(i + 1).padStart(2, "0");
  const runway = () => Math.max(1, sec.offsetHeight - stage.clientHeight);

  function marcar(i: number) {
    activo = i;
    steps.forEach((s, k) => {
      s.classList.toggle("is-on", k === i);
      s.classList.toggle("is-done", k < i);
      s.setAttribute("aria-current", k === i ? "step" : "false");
    });
    trail.forEach((t, k) => {
      t.classList.toggle("is-on", k === i);
      t.classList.toggle("is-done", k < i);
    });
    kicker!.textContent = `Paso ${pad(i)} de ${pad(N - 1)}`;
    pname!.textContent = steps[i].querySelector(".dala__label")?.textContent ?? "";
    ptext!.textContent = steps[i].querySelector(".dala__text")?.textContent ?? "";
    if (core) core.textContent = `${pad(i)} / ${pad(N - 1)}`;
    // pequeña entrada del texto nuevo (se reinicia la animación)
    panel!.classList.remove("is-swap");
    cancelAnimationFrame(swap);
    swap = requestAnimationFrame(() => { void panel!.offsetWidth; panel!.classList.add("is-swap"); });
  }

  function actualizar() {
    raf = 0;
    const q = clamp(-sec!.getBoundingClientRect().top / (runway() * HOLD), 0, 1);
    sec!.style.setProperty("--q", q.toFixed(4));
    const i = Math.min(N - 1, Math.floor(q * N + 1e-6));
    if (i !== activo) marcar(i);
  }
  const pedir = () => { if (!raf) raf = requestAnimationFrame(actualizar); };
  window.addEventListener("scroll", pedir, { ...opt, passive: true });
  window.addEventListener("resize", pedir, opt);
  actualizar();

  // Saltar a un paso: se desplaza la página hasta el punto del tramo donde ese paso queda activo
  function ir(i: number) {
    const top = sec!.getBoundingClientRect().top + window.scrollY;
    // justo donde el punto llega al nodo (el arco queda completo hasta ahí, no a medias)
    const y = top + runway() * HOLD * (i / N + 0.004);
    window.scrollTo({ top: y, behavior: "smooth" });
  }
  steps.forEach((s, i) => {
    s.tabIndex = 0;
    s.setAttribute("role", "button");
    s.setAttribute("aria-label", `Paso ${i + 1}: ${s.querySelector(".dala__label")?.textContent ?? ""}`);
    s.addEventListener("click", () => ir(i), opt);
    s.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(i); }
    }, opt);
  });

  window.addEventListener("pagehide", () => {
    ac.abort();
    cancelAnimationFrame(raf);
    cancelAnimationFrame(swap);
  }, { once: true });
}
