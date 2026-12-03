// Respaldo académico: al resaltar un logo (mouse o teclado) el panel de abajo cuenta qué aporta esa institución.
// Los logos son enlaces normales (abren la web en otra pestaña): sin JS todo sigue funcionando.
// La banda corre siempre; el CSS solo la frena con el mouse encima. Aquí se pausa además fuera de pantalla.

export function initBackers(): void {
  const sec = document.querySelector<HTMLElement>("[data-backers]");
  const info = sec?.querySelector<HTMLElement>(".backers__info");
  const rows = sec?.querySelector<HTMLElement>(".backers__rows");
  if (!sec || !info || !rows) return;
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  const base = info.dataset.default ?? "";

  const mostrar = (a: HTMLElement) => {
    const strong = document.createElement("strong");
    strong.textContent = a.dataset.name ?? "";
    info.replaceChildren(strong, document.createTextNode(`${a.dataset.role ?? ""}`));
  };
  const reset = () => { info.textContent = base; };
  const enlace = (t: EventTarget | null) => (t instanceof Element ? (t.closest(".backer") as HTMLElement | null) : null);

  rows.addEventListener("mouseover", (e) => { const a = enlace(e.target); if (a) mostrar(a); }, opt);
  rows.addEventListener("focusin", (e) => { const a = enlace(e.target); if (a) mostrar(a); }, opt);
  rows.addEventListener("mouseleave", reset, opt);
  rows.addEventListener("focusout", (e) => { if (!rows.contains(e.relatedTarget as Node | null)) reset(); }, opt);
  // Al volver a la página tras abrir un enlace el foco queda en el logo: no debe quedar su texto fijo
  window.addEventListener("pageshow", reset, opt);

  const io = new IntersectionObserver((e) => { sec.dataset.vis = e[0]?.isIntersecting ? "1" : "0"; });
  io.observe(sec);
  window.addEventListener("pagehide", () => { ac.abort(); io.disconnect(); }, { once: true });
}
