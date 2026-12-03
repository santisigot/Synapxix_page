// Carrusel 3D curvo de los pilares (WebGL con three.js, cargado bajo demanda).
// - Cada pilar es una tarjeta: un plano de 48x24 segmentos curvado como un cilindro en el vertex shader,
//   con esquinas redondeadas (SDF antialiasada) y una textura dibujada con las fuentes y colores del sitio.
// - Se maneja arrastrando (mouse o dedo) o con las flechas del teclado; al soltar se asienta en el pilar más cercano.
//   La rueda del mouse NO se intercepta: solo desplaza la página.
// - La "fase" es un índice flotante que persigue a la meta (amortiguada con 1 - exp(-13 dt)).
// - Un único requestAnimationFrame; se detiene al ocultar la pestaña o salir de pantalla.
// - Sin WebGL2 o sin JS la sección muestra el listado de tarjetas normal (que también sirve a lectores de pantalla).

type Tono = "cielo" | "lavanda" | "violeta";
type Pilar = { n: string; title: string; text: string; tono: Tono };

// Medidas del plano y de la pista (en unidades de la escena, antes de escalar a la pantalla)
const ANCHO = 2.38;
const ALTO = 1.5771;
const FOV = 65.7;
const CAM_Z = 8.1;
const RADIO_PISTA = 3.9;
const PROF_PISTA = 2.0;
const PASO_ANGULO = 0.73;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function hayWebGL2(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

export function initPillarsReel(): void {
  const section = document.querySelector<HTMLElement>("[data-pillars]");
  const stage = section?.querySelector<HTMLElement>(".pillars__stage") ?? null;
  const canvas = section?.querySelector<HTMLCanvasElement>(".pillars__canvas") ?? null;
  if (!section || !stage || !canvas) return;

  const pilares: Pilar[] = [...section.querySelectorAll<HTMLElement>("[data-pillar]")].map((el) => ({
    n: el.dataset.n ?? "",
    title: el.dataset.title ?? "",
    text: el.dataset.text ?? "",
    tono: (el.dataset.tono as Tono) ?? "cielo",
  }));
  if (pilares.length < 2 || !hayWebGL2()) return; // queda el listado de tarjetas

  section.dataset.reel = "on";

  let limpiar: (() => void) | null = null;
  let cargando = false;
  let cerrado = false;

  const arrancar = async () => {
    cargando = true;
    try {
      const THREE = await import("three");
      if (cerrado) return;
      limpiar = await montar(THREE, section, stage, canvas, pilares);
      if (cerrado) limpiar?.();
    } catch {
      // Si algo falla (red, GPU), se vuelve al listado de tarjetas
      delete section.dataset.reel;
    }
  };

  // three.js (pesado) se descarga solo cuando la sección está por aparecer
  const io = new IntersectionObserver((e) => {
    if (e[0]?.isIntersecting && !cargando) { io.disconnect(); void arrancar(); }
  }, { rootMargin: "800px 0px" });
  io.observe(section);

  window.addEventListener("pagehide", () => { cerrado = true; io.disconnect(); limpiar?.(); }, { once: true });
}

/* -------------------------------------------------------------------------------------------- */

const VERTEX = /* glsl */ `
  uniform float uBend;
  uniform float uTime;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vUv = uv;
    vec3 p = position;
    float halfW = ${(ANCHO / 2).toFixed(4)};
    float ang = (p.x / halfW) * uBend;
    float r = halfW / uBend;
    p.x = sin(ang) * r;
    p.z += (cos(ang) - 1.0) * r;
    p.y += sin(p.x * 2.2 + uTime * 0.7) * 0.006;
    vShade = abs(ang) / max(uBend, 0.0001);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAlpha;
  uniform float uAspect;
  varying vec2 vUv;
  varying float vShade;
  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float d = sdRoundBox(p, vec2(uAspect, 1.0) * 0.5, 0.07);
    float aa = fwidth(d);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    vec4 c = texture2D(uMap, vUv);
    float shade = 1.0 - 0.10 * vShade * vShade;
    gl_FragColor = vec4(c.rgb * shade, c.a * mask * uAlpha);
  }
`;

async function montar(
  THREE: typeof import("three"),
  section: HTMLElement,
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  pilares: Pilar[]
): Promise<() => void> {
  const N = pilares.length;
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  camera.position.set(0, 0, CAM_Z);
  const scene = new THREE.Scene();

  const texturas = await crearTexturas(THREE, pilares, renderer.capabilities.getMaxAnisotropy());

  const geometria = new THREE.PlaneGeometry(ANCHO, ALTO, 48, 24);
  const tarjetas = texturas.map((t) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: t }, uBend: { value: 0.3 }, uTime: { value: 0 }, uAlpha: { value: 1 }, uAspect: { value: ANCHO / ALTO } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide, // las caras que miran hacia atrás no se dibujan
    });
    const malla = new THREE.Mesh(geometria, material);
    scene.add(malla);
    return malla;
  });

  const ac = new AbortController();
  const opt = { signal: ac.signal };

  // ---------- medidas que dependen de la pantalla ----------
  let escala = 1;
  let baseY = 0; // las tarjetas bajan un poco para dejarle sitio al título arriba
  const ajustar = () => {
    // Se mide el canvas (no la sección): en móvil queda debajo del título y no lo tapa
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // La tarjeta central ocupa ~40% del ancho en escritorio y 77% en móvil
    const frac = w >= 900 ? 0.4 : w <= 520 ? 0.77 : 0.77 + ((w - 520) / 380) * (0.4 - 0.77);
    const k = 2 * Math.tan((FOV * Math.PI) / 360) * camera.aspect;
    escala = (frac * k * CAM_Z) / (ANCHO + frac * k * (PROF_PISTA - 0.28));
    baseY = -(w >= 900 ? 0.4 : 0) * escala;
  };
  ajustar();
  const ro = new ResizeObserver(() => { ajustar(); pedirFrame(); });
  ro.observe(stage);
  ro.observe(canvas);

  // ---------- meta (la fija el usuario) y fase (índice flotante que la persigue) ----------
  // Los índices son circulares: se puede seguir girando sin tope.
  let meta = 0;
  let fase = 0;

  let indiceVisible = -1;
  const describir = (i: number) => {
    if (i === indiceVisible) return;
    indiceVisible = i;
    const p = pilares[i];
    canvas.setAttribute("aria-label", `Pilar ${i + 1} de ${N}: ${p.title}. ${p.text}`);
  };

  const actualizar = (dt: number, ahora: number) => {
    if (reducido) fase = meta;
    else fase += (meta - fase) * (1 - Math.exp(-13 * dt));
    const vel = meta - fase; // lo que falta por recorrer, como medida de "velocidad"
    const bend = 0.3 + clamp(Math.abs(vel) * 0.12, 0, 0.12);
    const lean = reducido ? 0 : clamp(vel * 0.05, -0.1, 0.1);
    const paso = 0.52 * escala;
    describir((((Math.round(fase) % N) + N) % N));

    tarjetas.forEach((m, i) => {
      let rel = i - fase;
      rel = ((((rel + N / 2) % N) + N) % N) - N / 2; // envuelto a [-N/2, N/2)
      const theta = rel * PASO_ANGULO;
      const rotY = Math.atan2(PROF_PISTA * Math.sin(theta), RADIO_PISTA * Math.cos(theta));
      m.position.set(Math.sin(theta) * RADIO_PISTA * escala, rel * paso + baseY, (Math.cos(theta) * PROF_PISTA - 0.28) * escala);
      m.rotation.order = "YXZ";
      m.rotation.set(rel * -0.01 + lean * 0.4, rotY, lean);
      m.scale.setScalar(escala);
      const u = (m.material as import("three").ShaderMaterial).uniforms;
      u.uBend.value = bend;
      u.uTime.value = reducido ? 0 : ahora / 1000;
      // se desvanecen al acercarse al punto donde la pista "da la vuelta" (evita el salto al envolver)
      const alfa = clamp((N / 2 - Math.abs(rel)) / 0.7, 0, 1);
      u.uAlpha.value = alfa;
      m.visible = Math.cos(rotY) > 0.05 && alfa > 0.01;
    });
  };

  // ---------- un único requestAnimationFrame ----------
  let raf = 0;
  let ultimo = 0;
  let enPantalla = true;
  const activo = () => enPantalla && !document.hidden;

  const frame = (ahora: number) => {
    raf = 0;
    if (!activo()) return;
    const dt = Math.min((ahora - ultimo) / 1000, 0.05);
    ultimo = ahora;
    actualizar(dt, ahora);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  function pedirFrame() {
    if (raf || !activo()) return;
    ultimo = performance.now(); // sin acumular el tiempo que estuvo detenido
    raf = requestAnimationFrame(frame);
  }
  const parar = () => { cancelAnimationFrame(raf); raf = 0; };

  const io = new IntersectionObserver((e) => {
    enPantalla = e[0]?.isIntersecting ?? false;
    if (enPantalla) pedirFrame(); else parar();
  });
  io.observe(section);
  document.addEventListener("visibilitychange", () => { if (document.hidden) parar(); else pedirFrame(); }, opt);
  pedirFrame();

  // ---------- arrastre: izquierda avanza; al soltar se asienta en el pilar más cercano ----------
  // La rueda no se intercepta (solo baja la página). touch-action: pan-y deja el scroll vertical al navegador.
  let pid: number | null = null;
  let ox = 0;
  let velocidad = 0; // pilares por segundo, suavizada
  let tPrev = 0;
  const unPilar = () => Math.max(1, stage.clientWidth * 0.45); // píxeles de arrastre por pilar

  canvas.addEventListener("pointerdown", (e) => {
    pid = e.pointerId; ox = e.clientX; velocidad = 0; tPrev = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ya liberado */ }
    pedirFrame();
  }, opt);
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pid) return;
    const ahora = performance.now();
    const d = (-(e.clientX - ox)) / unPilar();
    ox = e.clientX;
    meta += d;
    const dts = Math.max(0.001, (ahora - tPrev) / 1000);
    velocidad = 0.8 * velocidad + 0.2 * (d / dts);
    tPrev = ahora;
  }, opt);
  const soltar = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch { /* ya liberado */ }
    // pequeña inercia: un lanzamiento rápido puede saltar como máximo un pilar más
    meta = Math.round(meta + (reducido ? 0 : clamp(velocidad * 0.18, -1, 1)));
  };
  canvas.addEventListener("pointerup", soltar, opt);
  canvas.addEventListener("pointercancel", soltar, opt);
  canvas.addEventListener("lostpointercapture", soltar, opt);

  // Teclado: flechas izquierda/derecha avanzan un pilar completo; Inicio vuelve al primero.
  // (Arriba/abajo no se tocan: siguen desplazando la página.) Hacer clic no abre nada.
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); meta = Math.round(meta) + 1; }
    else if (e.key === "ArrowLeft") { e.preventDefault(); meta = Math.round(meta) - 1; }
    else if (e.key === "Home") { e.preventDefault(); meta = Math.round(meta / N) * N; }
    else return;
    pedirFrame();
  }, opt);

  // ---------- limpieza ----------
  return () => {
    ac.abort();
    parar();
    io.disconnect();
    ro.disconnect();
    geometria.dispose();
    tarjetas.forEach((m) => (m.material as import("three").Material).dispose());
    texturas.forEach((t) => t.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };
}

/* ---------------------------------- texturas ---------------------------------- */

async function crearTexturas(THREE: typeof import("three"), pilares: Pilar[], anisotropia: number) {
  await Promise.all([
    document.fonts.load('800 120px "Plus Jakarta Sans"'),
    document.fonts.load('700 60px "Plus Jakarta Sans"'),
    document.fonts.load('400 40px "Nunito Sans"'),
  ]).catch(() => undefined);

  return pilares.map((p) => {
    const t = new THREE.CanvasTexture(dibujar(p));
    t.anisotropy = anisotropia;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  });
}

function envolver(g: CanvasRenderingContext2D, texto: string, x: number, y: number, maxAncho: number, interlinea: number): number {
  const palabras = texto.split(/\s+/);
  let linea = "";
  let yy = y;
  for (const pal of palabras) {
    const prueba = linea ? `${linea} ${pal}` : pal;
    if (g.measureText(prueba).width > maxAncho && linea) {
      g.fillText(linea, x, yy);
      linea = pal;
      yy += interlinea;
    } else linea = prueba;
  }
  if (linea) g.fillText(linea, x, yy);
  return yy;
}

// Colores planos de la marca para cada carta (sin degradados): fondo, texto, círculo del dibujo, trazo del dibujo y número grande
const NOCHE = "#102e4a", VIOLETA = "#715aff", CIELO = "#55c1ff";
const ESTILOS = [
  { fondo: NOCHE, texto: "#ffffff", circulo: VIOLETA, trazo: "#ffffff", numero: "rgba(255,255,255,0.07)", etiqueta: CIELO },
  { fondo: VIOLETA, texto: "#ffffff", circulo: NOCHE, trazo: CIELO, numero: "rgba(255,255,255,0.14)", etiqueta: "#ffffff" },
  { fondo: CIELO, texto: NOCHE, circulo: NOCHE, trazo: CIELO, numero: "rgba(16,46,74,0.10)", etiqueta: NOCHE },
  { fondo: NOCHE, texto: "#ffffff", circulo: CIELO, trazo: NOCHE, numero: "rgba(255,255,255,0.07)", etiqueta: CIELO },
];

// Dibujo grande de cada pilar, trazado a mano en una cuadrícula pequeña y escalado
function dibujarIcono(g: CanvasRenderingContext2D, i: number, cx: number, cy: number, color: string) {
  g.save();
  g.strokeStyle = color; g.fillStyle = color;
  g.lineCap = "round"; g.lineJoin = "round";
  const trazo = (d: string) => g.stroke(new Path2D(d));
  if (i === 0) {
    // control de juego (cuadrícula 32)
    g.translate(cx, cy); g.scale(18, 18); g.translate(-16, -17); g.lineWidth = 1.5;
    trazo("M9.5 9.5h13a5.8 5.8 0 0 1 5.6 4.3l1.5 5.6a3.7 3.7 0 0 1-6.4 3.3l-2.2-2.7h-8.2l-2.2 2.7a3.7 3.7 0 0 1-6.4-3.3l1.5-5.6a5.8 5.8 0 0 1 5.6-4.3z");
    trazo("M10.8 12.8v5.6M8 15.6h5.6");
    for (const [x, y] of [[20.8, 14.2], [24, 17.2]]) { g.beginPath(); g.arc(x, y, 1.4, 0, Math.PI * 2); g.fill(); }
  } else {
    g.translate(cx, cy); g.scale(22, 22); g.translate(-12, -12); g.lineWidth = 1.25;
    if (i === 1) {
      // ciclo (D.A.L.A.)
      trazo("M20 12a8 8 0 0 1-14 5.3"); trazo("M4 12a8 8 0 0 1 14-5.3"); trazo("M18.5 3v4h-4"); trazo("M5.5 21v-4h4");
    } else if (i === 2) {
      // grafo de conocimiento
      for (const [x, y] of [[6, 7], [18, 6], [12, 18]]) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
      trazo("M8.4 7.6l7.2-1.2M7.2 9.4l3.8 6.8M16.8 8.4l-3.8 7.6");
    } else {
      // portal docente: pantalla con visto bueno
      trazo("M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"); trazo("M8 21h8M12 17v4"); trazo("M8.5 10.5l2.5 2.5 4.5-4.5");
    }
  }
  g.restore();
}

// Carta del pilar: etiqueta "PILAR 0X", título y descripción a la izquierda; dibujo grande a la derecha, número gigante de fondo.
function dibujar(p: Pilar): HTMLCanvasElement {
  const W = 2048;
  const H = Math.round(W * (ALTO / ANCHO)); // 1357
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const idx = Math.max(0, Math.min(ESTILOS.length - 1, (parseInt(p.n, 10) || 1) - 1));
  const e = ESTILOS[idx];
  g.fillStyle = e.fondo;
  g.fillRect(0, 0, W, H);

  // número gigante, de fondo (abajo a la derecha)
  g.textAlign = "right"; g.textBaseline = "alphabetic";
  g.fillStyle = e.numero;
  g.font = '800 820px "Plus Jakarta Sans", sans-serif';
  g.fillText(p.n, W - 40, H + 150);
  g.textAlign = "left";

  // círculo plano con el dibujo del pilar
  g.fillStyle = e.circulo;
  g.beginPath(); g.arc(W * 0.77, H * 0.4, 330, 0, Math.PI * 2); g.fill();
  dibujarIcono(g, idx, W * 0.77, H * 0.4, e.trazo);

  // etiqueta
  g.textBaseline = "middle";
  g.fillStyle = e.etiqueta;
  g.font = '800 50px "Plus Jakarta Sans", sans-serif';
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "10px";
  g.fillText(`PILAR ${p.n}`, 110, 130);
  (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
  g.fillStyle = e.etiqueta; g.globalAlpha = 0.35;
  g.fillRect(110, 200, 150, 6);
  g.globalAlpha = 1;

  // título y descripción
  g.textBaseline = "alphabetic";
  g.fillStyle = e.texto;
  g.font = '800 128px "Plus Jakarta Sans", sans-serif';
  const yTitulo = envolver(g, p.title, 110, 560, 1060, 140);
  g.globalAlpha = 0.9;
  g.font = '400 56px "Nunito Sans", sans-serif';
  envolver(g, p.text, 110, yTitulo + 112, 1120, 78);
  g.globalAlpha = 1;
  return c;
}
