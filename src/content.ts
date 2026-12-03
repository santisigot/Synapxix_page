export const nav: { label: string; href: string }[] = [
  { label: "Proyecto", href: "#proyecto" },
  { label: "Cómo funciona", href: "#como-funciona" },
  { label: "Pilares", href: "#pilares" },
  { label: "Respaldo", href: "#respaldo" },
];

export const ctaLabel = "Sumá tu escuela";

export const hero = {
  name: "Synapxix",
  phrase: "Educación personalizada con juego e inteligencia artificial",
};

// `target` anima de 0 al valor final; sin `target` se muestra `display` tal cual.
export const counters: { display: string; target?: number; label: string }[] = [
  { display: "16", target: 16, label: "tipos de juegos: lingüísticos, lógicos, espaciales y auditivos" },
  { display: "4", target: 4, label: "pilares que sostienen la plataforma" },
  { display: "8", target: 8, label: "instituciones y actores tecnológicos vinculados al proyecto" },
  { display: "7–9", label: "años: edad de los chicos que ya lo están probando" },
];

export const about = {
  title: "Una plataforma donde jugar es aprender, y cada estudiante tiene su propio camino",
  text: "Synapxix combina juego e inteligencia artificial para adaptar el aprendizaje a cada estudiante, con base científica y con la revisión de un docente en cada recomendación.",
};

export const triad: { title: string; text: string }[] = [
  { title: "Gusto", text: "Las preferencias de aprendizaje de cada estudiante." },
  { title: "Interés", text: "Los temas que lo motivan y lo mantienen enganchado." },
  { title: "Nivel", text: "Su dominio actual de cada contenido curricular." },
];

export const why = {
  eyebrow: "Por qué ahora",
  title: "El momento de sumar la IA a la educación",
  text: "Singapur, los Países Bajos y los países nórdicos ya incorporaron la IA en su educación. Synapxix busca dar ese mismo paso, con una base sólida y estudios científicos que lo respalden.",
};

export const principles: { title: string; text: string }[] = [
  { title: "Todo es trazable", text: "Ningún estado existe sin la evidencia que lo originó." },
  { title: "Privacidad por diseño", text: "Los motores ven un seudónimo y hay consentimiento informado." },
  { title: "Un docente decide", text: "En modo sombra la IA recomienda y una persona aprueba o corrige." },
];

export const dala = {
  eyebrow: "El corazón del proyecto",
  title: "D.A.L.A., el motor adaptativo",
  text: "Dynamic Adaptive Learning Architecture: cada decisión se puede rastrear de punta a punta.",
};

// Resúmenes breves que se muestran al pasar el mouse por cada paso (redactados a partir de la presentación).
export const dalaSteps: { name: string; text: string }[] = [
  { name: "Evidencia", text: "Se recoge lo que el estudiante hace al jugar. Es el punto de partida de todo lo demás." },
  { name: "Estado", text: "Con esa evidencia se estima su gusto, su interés y su nivel. Ningún estado existe sin la evidencia que lo originó." },
  { name: "Decisión", text: "El motor decide qué intervención recomendar a partir de la evidencia, con trazabilidad completa." },
  { name: "Intervención", text: "Se propone la actividad o el ajuste. En modo sombra la IA recomienda y una persona aprueba o corrige." },
  { name: "Resultado", text: "Se observa cómo respondió el estudiante a esa intervención." },
  { name: "Actualización", text: "Con ese resultado se actualiza lo que sabemos del estudiante, y cada cambio queda registrado." },
];

export const pillarsIntro = {
  eyebrow: "Cómo está construido",
  title: "Cuatro pilares",
};

export const pillars: { n: string; title: string; text: string }[] = [
  { n: "01", title: "Experiencia gamificada", text: "Recorridos de aprendizaje con 16 tipos de juegos: lingüísticos, lógicos, espaciales y auditivos." },
  { n: "02", title: "Motor adaptativo D.A.L.A.", text: "Decide qué intervención recomendar a partir de evidencia, con trazabilidad completa." },
  { n: "03", title: "Grafo de conocimiento e IA", text: "Relaciona temas, prerrequisitos y preferencias, y analiza con varios modelos de IA." },
  { n: "04", title: "Portal docente", text: "Métricas por curso y por estudiante, y revisión humana de cada recomendación." },
];

export const teachers = {
  eyebrow: "Para docentes",
  title: "Tecnología que te acompaña, no que te reemplaza",
  text: "Synapxix pone la IA al servicio de tu criterio: vos ves, revisás y decidís.",
};

export const teacherBenefits: { icon: "chart" | "check" | "shield" | "game"; title: string; text: string }[] = [
  { icon: "chart", title: "Métricas claras", text: "Seguí el avance de cada curso y de cada estudiante en un mismo lugar." },
  { icon: "check", title: "Revisión humana", text: "La IA recomienda y una persona aprueba o corrige cada recomendación." },
  { icon: "shield", title: "Privacidad primero", text: "Los motores ven un seudónimo y hay consentimiento informado." },
  { icon: "game", title: "Aprender jugando", text: "16 tipos de juegos que mantienen a los estudiantes enganchados." },
];

export const backersIntro = {
  eyebrow: "Respaldo académico",
  title: "Una red académica detrás del producto",
};

export const backers: { id: string; name: string; role: string; href: string }[] = [
  { id: "uner", name: "Universidad Nacional de Entre Ríos", role: "Estudios y papers sobre salud mental y ambiental.", href: "https://uner.edu.ar/" },
  { id: "unam", name: "UNAM, México", role: "Estudios y papers de psicopedagogía.", href: "https://www.unam.mx/" },
  { id: "lanube", name: "Polo Tecnológico La Nube", role: "Vínculo entre universidades, escuelas y actores tecnológicos.", href: "https://lanube.cdeluruguay.gob.ar/" },
  { id: "uader", name: "UADER", role: "Articulación académica y práctica educativa.", href: "https://uader.edu.ar/" },
  { id: "utn", name: "UTN", role: "Instrumentación conductual y ciencia de datos.", href: "https://www.frcu.utn.edu.ar/" },
  { id: "ucu", name: "Universidad de Concepción del Uruguay", role: "Adopción docente del aprendizaje adaptativo.", href: "https://ucu.edu.ar/" },
  { id: "umng", name: "Universidad Militar Nueva Granada", role: "Narrativas interactivas y diseño multimedia.", href: "https://umng.edu.co/" },
  { id: "poli", name: "Politécnico Grancolombiano", role: "Tecnologías adaptativas y analítica del aprendizaje.", href: "https://www.poli.edu.co/" },
];

export const contact = {
  title: "Sumá tu escuela a Synapxix",
  text: "Escribinos y coordinamos cómo sumar a tu escuela a las pruebas y a la próxima demo.",
  eyebrow: "Sumate al proyecto",
  button: "Escribinos",
  chips: ["Un docente decide", "Privacidad por diseño", "Respaldo de UNER y UNAM"],
  closing: "Bienvenidos a Synapxix.",
};

// Cosas clave del proyecto: discos que flotan en el hero, chocan entre sí, rebotan contra el logo y se pueden arrastrar y lanzar.
//  kind: uni (institución) | pilar (los 4 pilares) | dato (dato clave, violeta) | dato2 (dato clave, celeste)
//  big / small: texto grande y texto chico dentro del disco; title: nombre completo (ayuda al pasar el mouse)
//  rad: radio base en px (escritorio); x, y: posición inicial en escritorio (% de la pantalla);
//  mx, my: posición en móvil (si faltan, el disco no se muestra en móvil).
//  `big` de las universidades es su sigla hasta contar con los logos oficiales.
export type Disco = {
  kind: "uni" | "pilar" | "dato" | "dato2";
  big: string;
  small?: string;
  title: string;
  rad: number;
  x: number; y: number;
  mx?: number; my?: number;
  logo?: string; // universidades: id del logo (src/assets/universidades)
  icon?: string; // pilares y datos: nombre del icono (ver Hero.astro)
};

export const discs: Disco[] = [
  { kind: "uni", logo: "uner", big: "UNER", title: "Universidad Nacional de Entre Ríos", rad: 60, x: 6, y: 19, mx: 6, my: 31 },
  { kind: "uni", logo: "unam", big: "UNAM", title: "UNAM, México", rad: 58, x: 70, y: 14, mx: 50, my: 9 },
  { kind: "uni", logo: "uader", big: "UADER", title: "UADER", rad: 56, x: 24, y: 12 },
  { kind: "uni", logo: "utn", big: "UTN", title: "UTN", rad: 54, x: 80, y: 33, mx: 56, my: 66 },
  { kind: "uni", logo: "ucu", big: "UCU", title: "Universidad de Concepción del Uruguay", rad: 56, x: 3, y: 45, mx: 50, my: 84 },
  { kind: "uni", logo: "umng", big: "UMNG", title: "Universidad Militar Nueva Granada", rad: 60, x: 74, y: 60 },
  { kind: "uni", logo: "poli", big: "PG", title: "Politécnico Grancolombiano", rad: 58, x: 12, y: 79 },
  { kind: "uni", logo: "lanube", big: "LN", title: "Polo Tecnológico La Nube", rad: 54, x: 58, y: 85 },
  { kind: "pilar", icon: "game", big: pillars[0].n, small: "Juego", title: pillars[0].title, rad: 58, x: 27, y: 30, mx: 4, my: 12 },
  { kind: "pilar", icon: "loop", big: pillars[1].n, small: "D.A.L.A.", title: pillars[1].title, rad: 58, x: 60, y: 24, mx: 4, my: 67 },
  { kind: "pilar", icon: "graph", big: pillars[2].n, small: "Grafo + IA", title: pillars[2].title, rad: 58, x: 20, y: 62 },
  { kind: "pilar", icon: "screen", big: pillars[3].n, small: "Docente", title: pillars[3].title, rad: 56, x: 68, y: 73, mx: 2, my: 88 },
  { kind: "dato", icon: "dice", big: "16", small: "juegos", title: "16 tipos de juegos", rad: 52, x: 44, y: 11, mx: 34, my: 22 },
  { kind: "dato", icon: "person", big: "Docente", small: "decide", title: "Un docente decide", rad: 56, x: 80, y: 48, mx: 52, my: 30 },
  { kind: "dato2", icon: "shield", big: "Privacidad", small: "por diseño", title: "Privacidad por diseño", rad: 58, x: 36, y: 87, mx: 20, my: 76 },
  { kind: "dato2", icon: "star", big: "7–9", small: "años", title: "Chicos de 7 a 9 años", rad: 48, x: 7, y: 31 },
  { kind: "dato", icon: "route", big: "Trazable", small: "todo es", title: "Todo es trazable", rad: 54, x: 82, y: 84 },
];
