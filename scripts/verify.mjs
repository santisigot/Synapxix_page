import { readFileSync, existsSync, readdirSync } from 'node:fs';

const file = 'dist/index.html';
const failures = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); };

check(existsSync(file), `no existe ${file}`);
const html = existsSync(file) ? readFileSync(file, 'utf8') : '';
const has = (s) => html.includes(s);

// --- aserciones por tarea ---
check(has('Synapxix'), 'falta "Synapxix"');
// T2: base
check(has('href="#contacto"'), 'falta botón a #contacto');
for (const a of ['#proyecto', '#como-funciona', '#pilares', '#respaldo'])
  check(has(`href="${a}"`), `falta ancla de menú ${a}`);
check(has('logo-azul.png'), 'falta logo azul');
check(has('logo-claro.png'), 'falta logo claro');
// T3: hero, banda, about
check(has('Educación personalizada con juego e inteligencia artificial'), 'falta título del hero');
for (const w of ['Gusto', 'Interés', 'Nivel'])
  check(has(w), `falta "${w}"`);
check(has('data-target="16"'), 'falta contador de 16 juegos');
check(!/counter__plus/.test(html), 'los contadores no deben llevar "+" (la presentación da cifras exactas)');
check(has('id="proyecto"'), 'falta id="proyecto"');
// Revisión final
check(html.search(/<h2/) !== -1 && html.search(/<h2/) < html.search(/<h[34]/), 'el primer título tras el h1 debe ser h2 (no saltar niveles)');
check(!/background:var\(--azul\);color:#fff/.test(html), 'blanco sobre Azul rompe la regla de contraste');
check(!/instituciones académicas/.test(html), 'el contador no debe llamar "académicas" al Polo Tecnológico');
if (html.includes('.example')) console.warn('verify: AVISO — el correo de contacto sigue siendo el de ejemplo (src/config.ts).');
// Efecto de palabras que se asientan en los títulos de sección
// 18 tarjetas con efecto: 3 Gusto/Interés/Nivel + 3 Por qué + 4 Docentes + 8 Respaldo (los Pilares usan el carrusel 3D)
check((html.match(/class="split"/g) ?? []).length === 27, 'deben animarse 27 textos con SplitText: 7 títulos de sección + título y texto de las 10 tarjetas');
check((html.match(/<(?:div|li)[^>]*\sdata-tilt[\s>]/g) ?? []).length === 10, 'las 10 tarjetas deben ser inclinables (data-tilt)');
// Las 18 tarjetas inclinables entran con "settle" (como el texto)
check((html.match(/<(?:div|li)[^>]*class="[^"]*\bsettle\b/g) ?? []).length === 10, 'las 10 tarjetas deben entrar con el efecto "settle" (como el texto)');
// Pilares: carrusel 3D curvo controlado por el scroll (WebGL), con listado accesible de respaldo
check(/<section[^>]*\sdata-pillars[\s>]/.test(html) && /<canvas[^>]*class="pillars__canvas"/.test(html), 'la sección de pilares debe tener el escenario con el canvas del carrusel 3D');
check((html.match(/<article[^>]*\sdata-pillar[\s>]/g) ?? []).length === 4, 'los 4 pilares deben seguir en el HTML como listado accesible (respaldo sin WebGL)');
check(!plano0().includes('Deslizá o arrastrá para explorar') && !html.includes('pillars__hint'), 'la pista "Deslizá o arrastrá para explorar" debe haberse quitado');
check(!html.includes('pillar__tag') && !html.includes('data-tag='), 'las tarjetas de los pilares no deben llevar la etiqueta de arriba a la derecha (Para estudiantes, Para docentes, etc.)');
check(!/--pasos/.test(html), 'los pilares ya no usan un recorrido de scroll fijo (la rueda solo desplaza la página)');
check(!html.includes('WebGLRenderer'), 'three.js no debe cargarse en la página inicial (solo bajo demanda, en un archivo aparte)');
check(existsSync('dist/_astro') && readdirSync('dist/_astro').some((f) => f.endsWith('.js') && readFileSync(`dist/_astro/${f}`, 'utf8').includes('WebGLRenderer')), 'three.js debe empaquetarse como archivo aparte');
function plano0() { return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); }
check(!/(triad__card|why__card|benefit |backer )[^"]*reveal/.test(html), 'las tarjetas ya no deben usar el fundido simple (.reveal)');
check(!/why__card--violeta[^{]*\{[^}]*background:\s*var\(--violeta\)\s*[;}]/.test(html + (existsSync('dist/_astro') ? readdirSync('dist/_astro').filter((f) => f.endsWith('.css')).map((f) => readFileSync(`dist/_astro/${f}`, 'utf8')).join('') : '')), 'la tarjeta "Un docente decide" no debe ser violeta sólido (desentona con las otras, que son tonos suaves)');
{
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1] ?? '';
  check(h1.length > 0 && !h1.includes('split'), 'el título del hero no debe usar SplitText');
  const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1]);
  const texto = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  check(h2s.some((s) => texto(s) === 'El momento de sumar la IA a la educación'), 'el título dividido debe conservar el texto completo y legible');
}
// Tarjeta foil 2.5D: ahora solo en el contacto (el hero tiene la animación de arranque)
check((html.match(/<div[^>]*\sdata-foil-card[\s>]/g) ?? []).length === 1, 'debe quedar 1 sola tarjeta interactiva (la del contacto)');
check((html.match(/aria-label="Tarjeta[^"]+"/g) ?? []).length === 1, 'la tarjeta debe exponer una descripción accesible');
check(has('hstage--violeta'), 'la tarjeta del contacto debe ser violeta (que combine con su fondo)');
// Hero: el logo se dibuja con la animación SVG del proyecto -> discos con física flotando -> (scroll) se dispersan -> logo + Synapxix + frase
{
  const hero = (html.match(/<section[^>]*class="hero[^"]*"[\s\S]*?<\/section>/) ?? [''])[0];
  check(hero.length > 0, 'debe existir la sección del hero');
  check(/data-hero/.test(hero) && /class="hero__logo"/.test(hero), 'el hero debe tener el logo');
  check(/class="logo-svg"/.test(hero) && /id="Estrella____relleno"/.test(hero) && /id="Dibujo_progresivo"/.test(hero), 'el logo debe ser la animación SVG (dibujo progresivo -> estrella -> cara)');
  check(!/repeatCount="indefinite"|linear infinite/.test(hero), 'la animación del logo debe reproducirse una sola vez (no en bucle)');
  check(/<div[^>]*class="hero__discs"[^>]*role="group"[^>]*tabindex="0"[^>]*aria-label="[^"]+"/.test(hero), 'los discos forman un grupo enfocable con nombre accesible (flechas y barra espaciadora)');
  check((hero.match(/<div[^>]*class="disc disc--/g) ?? []).length === 17, 'el hero debe tener 17 discos (universidades, pilares y datos clave)');
  check(!/<ul[^>]*class="hero__floaters"|<li[^>]*class="floater/.test(hero), 'las tarjetas flotantes anteriores deben haberse reemplazado por discos');
  check(/<h1[^>]*>\s*Synapxix\s*<\/h1>/.test(hero), 'el hero debe mostrar "Synapxix" como título principal');
  const plano = hero.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check(plano.includes('Educación personalizada con juego e inteligencia artificial'), 'el hero debe llevar una frase (la propuesta del proyecto)');
  check(!/<a[\s>]/.test(hero), 'el hero no lleva botones ni enlaces: solo logo, Synapxix y la frase');
  check(!/data-foil-card/.test(hero), 'la tarjeta foil no va en el hero');
  check((hero.match(/<img[^>]*class="disc__logo"[^>]*alt="Logo de [^"]+"/g) ?? []).length === 8, 'los 8 discos de universidades deben mostrar su logo (imagen con texto alternativo), no solo texto');
  check((hero.match(/<svg[^>]*class="disc__icon"/g) ?? []).length === 9, 'los 9 discos de pilares y datos clave deben llevar un icono');
}
check(has('dataset.tone') && (html.match(/<section[^>]*\sdata-nav="/g) ?? []).length === 3, 'la barra debe tomar el color del hero y D.A.L.A. (noche) y del contacto (violeta): 3 secciones con data-nav');
// D.A.L.A.: ciclo en anillo que avanza con el scroll (lo anima dalaRing.ts); sin JS queda la lista de los 6 pasos
{
  const dala = (html.match(/<section[^>]*\sdata-dala[\s>][\s\S]*?<\/section>/) ?? [''])[0];
  check(dala.length > 0, 'debe existir la sección de D.A.L.A.');
  check((dala.match(/<li[^>]*class="dala__step[ "]/g) ?? []).length === 6, 'los 6 pasos de D.A.L.A. deben ser elementos de una lista ordenada');
  check(/<ol[^>]*class="dala__steps"/.test(dala), 'los pasos van en una <ol> (sirve de respaldo sin JavaScript)');
  check(/<svg[^>]*class="dala__ring"/.test(dala) && /class="dala__dot"/.test(dala), 'debe haber un anillo (svg) con un punto que recorre el ciclo');
  check(/<div[^>]*class="dala__panel"[^>]*aria-live="polite"/.test(dala), 'el paso activo se muestra en un panel anunciado a lectores de pantalla (aria-live)');
  check(!/<details|dala__row|dala__sum/.test(dala), 'las filas desplegables anteriores deben haberse reemplazado');
  check(!/gradient\(|blur\(/.test(dala), 'D.A.L.A. no usa degradados ni brillos difusos');
}
check(!has('hchip'), 'las etiquetas flotantes (Gusto, Interés, Nivel) deben haberse quitado');
check((html.match(/class="hspark/g) ?? []).length >= 3, 'debe haber destellos sutiles alrededor de la tarjeta');
check(!has('hero__card') && !has('contact__art'), 'las ilustraciones estáticas anteriores deben haberse reemplazado');
// T5: docentes, respaldo, contacto
for (const a of ['respaldo', 'contacto']) check(has(`id="${a}"`), `falta id="${a}"`);
{
  // El texto de las tarjetas va dividido en palabras (SplitText): se compara el texto sin etiquetas.
  const plano = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const w of ['Universidad Nacional de Entre Ríos', 'UNAM', 'UADER', 'UTN', 'Polo Tecnológico La Nube', 'Universidad de Concepción del Uruguay', 'Universidad Militar Nueva Granada', 'Politécnico Grancolombiano'])
    check(plano.includes(w), `falta "${w}"`);
}
// Secciones y marcas quitadas a pedido
check(!has('id="equipo"') && !has('Hacia la demo') && !has('Fernando Hirschfeld'), 'no deben aparecer las secciones "Qué sigue" ni "El equipo"');
check(!has('Confirmada'), 'ninguna institución debe llevar el sello "Confirmada"');
{
  // Respaldo académico: los logos de las 8 instituciones recorren la pantalla y cada uno lleva a su web
  const sec = (html.match(/<section[^>]*id="respaldo"[\s\S]*?<\/section>/) ?? [''])[0];
  const links = { 'uner.edu.ar': 'UNER', 'www.unam.mx': 'UNAM', 'lanube.cdeluruguay.gob.ar': 'La Nube', 'uader.edu.ar': 'UADER', 'www.frcu.utn.edu.ar': 'UTN', 'ucu.edu.ar': 'UCU', 'umng.edu.co': 'UMNG', 'www.poli.edu.co': 'Poli' };
  for (const [host, n] of Object.entries(links))
    check(new RegExp(`<a[^>]*href="https://${host.replace(/\./g, '\.')}/"[^>]*target="_blank"[^>]*rel="noopener noreferrer"`).test(sec), `el logo de ${n} debe enlazar a https://${host}/ (nueva pestaña, rel seguro)`);
  check((sec.match(/<img[^>]*class="backer__logo"[^>]*alt="[^"]+"/g) ?? []).length >= 8, 'cada logo debe ser una imagen con texto alternativo');
  check((sec.match(/class="backers__row"/g) ?? []).length === 1, 'los logos corren en una sola fila (un solo carrusel)');
  check(!/Pasá el mouse o tocá/.test(sec), 'no debe aparecer el texto guía bajo los logos');
  check(/class="backers__info"[^>]*aria-live="polite"/.test(sec), 'debe haber un panel que cuenta qué aporta la institución resaltada');
  check(!/<a[^>]*class="backer[^"]*"[^>]*>(?:(?!<\/a>)[\s\S])*gradient/.test(sec), 'los logos no llevan degradados');
}
check(!/why__card--blanco/.test(html), 'la tarjeta "Un docente decide" no puede ser blanca sobre fondo casi blanco');
{
  const css = existsSync('dist/_astro')
    ? readdirSync('dist/_astro').filter((f) => f.endsWith('.css')).map((f) => readFileSync(`dist/_astro/${f}`, 'utf8')).join('\n')
    : '';
  check(/min-height:\s*100svh/.test(html + css), 'el hero debe ocupar toda la pantalla (min-height: 100svh)');
  check(!/0\s+0\s+36px\s+36px/.test(html + css), 'el hero no debe tener esquinas redondeadas');
  check(!/clamp\(0px,\s*1\.5vw,\s*20px\)/.test(html + css), 'D.A.L.A. y contacto deben llegar hasta los bordes (sin margen lateral)');
  check(!/\.contact\{[^}]*border-radius/.test(html + css), 'el contacto no debe tener esquinas redondeadas');
  check(has('contact__chip'), 'el contacto debe incluir los distintivos (chips)');
  // D.A.L.A.: los pasos no se solapan, el hover conserva la paleta y las secciones a pantalla completa se imantan
  check(!/dala__step[^{]*:hover[^{]*\{[^}]*(#6a53f2|#34269f)/.test(html + css), 'el hover de los pasos no debe cambiar a un violeta fuerte (rompe la paleta azul noche)');
  // Sin overflow:hidden "a secas" en las secciones a pantalla completa: se pueden desplazar por dentro al enfocar y dejan un hueco abajo.
  for (const sec of ['hero', 'dala', 'contact']) {
    const reglas = [...(html + css).matchAll(new RegExp(`\\.${sec}(?:\\[[^\\]]*\\])?\\{[^}]*\\}`, 'g'))].map((m) => m[0]);
    check(reglas.some((r) => /overflow:\s*clip/.test(r)), `.${sec} debe usar overflow: clip (con hidden la sección se desplaza por dentro)`);
  }
  check(!(html + css).match(/\.dala__icon(?:\[[^\]]*\])?\{[^}]*(border|border-radius)/), 'el + / − de las filas debe ir solo, sin círculo ni borde');
  {
    // El hero nuevo no debe usar degradados (ni brillos difusos): fondo y colores planos
    const reglas = [...(html + css).matchAll(/\.(?:hero|floater|fl-)[^{}]*\{[^}]*\}/g)].map((m) => m[0]);
    check(reglas.length > 0, 'debe haber estilos del hero');
    check(!reglas.some((r) => /gradient\(|blur\(/.test(r.replace(/backdrop-filter:[^;}]*/g, ''))), 'el hero no debe usar degradados ni brillos difusos (se ve "demasiado IA")');
  }
  check(!/left:\s*-22px/.test(html + css), 'la carta ampliada no debe desbordarse sobre la vecina (nada de left:-22px)');
  check(/scroll-snap-type:\s*y\s+proximity/.test(html + css) && /scroll-snap-align:\s*start/.test(html + css), 'el hero, D.A.L.A. y el contacto deben imantarse a la pantalla (scroll-snap)');
  // Texto nítido: la tarjeta inclinable no puede usar will-change, filter ni scale() (ablandan el texto al animarse).
  const tilt = (html + css).match(/\.tilt__card[^{]*\{[^}]*\}/g) ?? [];
  check(tilt.length > 0, 'debe existir el estilo compartido .tilt__card');
  check(!tilt.some((r) => /will-change|filter:|scale\(/.test(r)), '.tilt__card no debe usar will-change, filter ni scale() (el texto se ve borroso)');
  check((`${html}${css}`.match(/min-height:\s*100svh/g) ?? []).length >= 3, 'el hero, D.A.L.A. y el contacto deben ocupar toda la pantalla (min-height: 100svh)');
  check(!/class="marquee/.test(html), 'la banda de frases bajo el hero se quitó a pedido');
  check(!/class="(?:[^"]*\s)?divider(?:\s[^"]*)?"/.test(html), 'no debe haber separadores entre secciones (se quitaron a pedido)');
}
{
  // Caché: el HTML siempre se revalida (así cualquier navegador ve la última versión); los archivos con hash en /_astro son inmutables
  const v = existsSync('vercel.json') ? JSON.parse(readFileSync('vercel.json', 'utf8')) : { headers: [] };
  const regla = (src) => (v.headers ?? []).find((h) => h.source.includes(src))?.headers?.[0]?.value ?? '';
  check(/must-revalidate/.test(regla('(?!_astro/)')) && /max-age=0/.test(regla('(?!_astro/)')), 'vercel.json: las páginas (HTML) deben revalidarse siempre (max-age=0, must-revalidate)');
  check(/immutable/.test(regla('/_astro/')), 'vercel.json: los archivos con hash de /_astro deben ser inmutables');
}
check(/href="mailto:[^"]+"/.test(html), 'falta enlace mailto:');
check(!/Precio|\$100|Suscrib/i.test(html), 'aparece contenido de precios/suscripción');
// T4: por qué, D.A.L.A., pilares
check(has('id="como-funciona"'), 'falta id="como-funciona"');
check(has('id="pilares"'), 'falta id="pilares"');
check(has('Un docente decide'), 'falta "Un docente decide"');
{
  const pasos = ['Evidencia', 'Estado', 'Decisión', 'Intervención', 'Resultado', 'Actualización'];
  const pos = pasos.map((p) => html.search(new RegExp(`<span class="dala__label"[^>]*>${p}</span>`)));
  check(pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1])), 'los 6 pasos de D.A.L.A. faltan o están desordenados');
}

// Todo el sitio en colores planos: ningún degradado ni brillo difuso (se ve "demasiado IA")
{
  function* archivos(dir) {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = `${dir}/${f.name}`;
      if (f.isDirectory()) yield* archivos(p);
      else yield p;
    }
  }
  const prohibidos = [[/gradient\(/i, 'degradado'], [/filter:\s*blur\(/, 'brillo difuso (filter: blur)']];
  for (const f of archivos('src')) {
    if (!/\.(astro|css|ts)$/.test(f)) continue;
    const txt = readFileSync(f, 'utf8');
    for (const [re, nombre] of prohibidos) check(!re.test(txt), `${f.replace(/\\/g, '/')}: usa ${nombre}`);
  }
}

if (failures.length) {
  console.error('verify: FALLÓ\n - ' + failures.join('\n - '));
  process.exit(1);
}
console.log('verify: OK');
