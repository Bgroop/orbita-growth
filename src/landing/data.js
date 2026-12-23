const S = (sign, value, suf, label, sub, dec) => ({ sign, value, suf, label, sub, dec: dec || 0 });

const CASES = [
  { id: "uandes", name: "Clínica Universidad de los Andes", short: "Clínica UANDES", period: "1 año", logo: null,
    intro: "Tras un año como agencia, estos son los resultados obtenidos a partir de las estrategias de conversión implementadas para los servicios comerciales foco de Clínica Universidad de los Andes.",
    stats: [S("+", 304, "%", "conversión", "U. Paciente Regional"), S("−", 62, "%", "costo", "U. Paciente Regional"), S("+", 2316, "%", "tráfico", "U. Medicina Preventiva"), S("+", 5342, "%", "tráfico", "U. Paciente Internacional"), S("+", 73, "%", "conversión", "Seguro UANDES / SURA"), S("+", 80, "%", "conversión", "Convenio Escolar de Accidentes")] },
  { id: "valdivia", name: "Clínica Alemana Valdivia", short: "Alemana Valdivia", period: "7 meses", logo: "clinica-alemana-valdivia",
    intro: "En 7 meses de implementación de la estrategia de Growth, mediante optimización y pruebas constantes.",
    stats: [S("", 1700000, "", "impresiones", "+98% visibilidad pagada"), S("+", 376, "%", "tráfico pagado", "sobre 13 mil visitas"), S("+", 220, "%", "conversión", "triplicó su volumen"), S("−", 24, "%", "costo por conversión", ""), S("−", 54, "%", "CPC", "")] },
  { id: "temuco", name: "Clínica Alemana Temuco", short: "Alemana Temuco", period: "5 meses", logo: "clinica-alemana-temuco",
    intro: "Luego de 5 meses de implementación de la estrategia de Growth.",
    stats: [S("", 1200000, "", "impresiones", "visibilidad pagada"), S("+", 544, "%", "impresiones", "estrategias de branding"), S("+", 118, "%", "tráfico pagado", "sobre 15 mil visitas"), S("+", 176, "%", "conversión", "casi triplicó su volumen")] },
  { id: "colonial", name: "Clínica Colonial", short: "Clínica Colonial", period: "B2C integral", logo: "clinica-colonial",
    intro: "Ingresamos como agencia para impulsar integralmente el negocio B2C, conectando visibilidad, consideración y conversión, transformando el reconocimiento de marca en resultados concretos.",
    stats: [S("", 580000, "", "impresiones", "desde 40.000"), S("×", 5, "", "tráfico", "casi 5 veces desde el inicio"), S("+", 264, "%", "conversiones", "llegando a 1.437"), S("", 1437, "", "conversiones", ""), S("−", 12.6, "%", "costo por conversión", "pese al mayor volumen", 1)] },
  { id: "andes", name: "Grupo Andes Salud", short: "Grupo Andes Salud", period: "Estrategia 360", logo: "andes-salud",
    intro: "Como agencia trabajamos la estrategia 360 desde sus inicios: desarrollamos su marca, propósito, su tagline, estrategia de posicionamiento, relacional, contenido y atracción de pacientes.",
    stats: [S("+", 1440, "%", "conversiones", "2025 · rebranding 360°"), S("+", 1647, "%", "impresiones", "2025 · rebranding 360°"), S("+", 1734, "%", "tráfico", "2025 · rebranding 360°"), S("×", 15, "", "conversiones", "último año"), S("×", 17, "", "tráfico", "último año"), S("−", 40, "%", "CPC", "")] },
  { id: "cumbre", name: "Clínica Dental Cumbre", short: "Clínica Dental Cumbre", period: "1 año", logo: "clinica-dental-cumbre",
    intro: "Potenciamos los servicios comerciales foco con una estrategia integral de conversión. Estos son los resultados de un año de trabajo.",
    stats: [S("+", 252, "%", "conversiones", ""), S("−", 62, "%", "costo por conversión", ""), S("+", 75, "%", "tráfico", ""), S("−", 24, "%", "CPC", ""), S("", 16, "%", "tasa de conversión", "desde 8% · +8 pp")] },
];

const SHAPES = [
  { name: "Osa Mayor", pts: [[8, 22], [26, 30], [42, 46], [68, 40], [74, 72], [46, 78]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]] },
  { name: "Orión", pts: [[26, 16], [74, 20], [50, 50], [28, 88], [76, 84], [50, 4]], edges: [[5, 0], [5, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
  { name: "Casiopea", pts: [[8, 30], [28, 70], [50, 42], [72, 74], [92, 28]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { name: "Cruz del Sur", pts: [[50, 6], [26, 44], [76, 52], [50, 94]], edges: [[0, 3], [1, 2]] },
  { name: "Osa Menor", pts: [[10, 16], [30, 30], [46, 50], [70, 42], [76, 76]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2]] },
  { name: "Escorpión", pts: [[88, 8], [80, 30], [66, 50], [48, 70], [26, 84], [10, 64]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  { name: "Lira", pts: [[50, 6], [34, 40], [64, 44], [40, 84], [72, 88]], edges: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
];
function fitShape(sh, n) {
  const pts = (Array.isArray(sh && sh.pts) ? sh.pts : []).filter((p) => Array.isArray(p) && p.length >= 2 && isFinite(p[0]) && isFinite(p[1])).slice(0, n).map((p) => [p[0], p[1]]);
  const edges = (Array.isArray(sh && sh.edges) ? sh.edges : []).filter((e) => Array.isArray(e) && e[0] < pts.length && e[1] < pts.length);
  while (pts.length < n) {
    let best = null, bd = -1;
    for (let gx = 10; gx <= 90; gx += 8) for (let gy = 8; gy <= 92; gy += 8) {
      const d = pts.length ? Math.min(...pts.map(([x, y]) => (x - gx) ** 2 + (y - gy) ** 2)) : 1;
      if (d > bd) { bd = d; best = [gx, gy]; }
    }
    if (pts.length) { let j = 0, jd = Infinity; pts.forEach(([x, y], k) => { const d = (x - best[0]) ** 2 + (y - best[1]) ** 2; if (d < jd) { jd = d; j = k; } }); edges.push([j, pts.length]); }
    pts.push(best);
  }
  return { pts, edges };
}
CASES.forEach((c, i) => { const sh = SHAPES[i % SHAPES.length]; const f = fitShape(sh, c.stats.length); c.shape = f.pts; c.edges = f.edges; c.constellation = sh.name; });

const fmt = (v, dec) => {
  const fixed = Number(v).toFixed(dec || 0);
  const [int, frac] = fixed.split(".");
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (frac ? "," + frac : "");
};
const fmtStat = (s, v = s.value) => `${s.sign}${fmt(v, s.dec)}${s.suf}`;

const SERVICES = [
  { id: "review", name: "Review", tag: "Diagnóstico",
    short: "Diagnóstico inicial para detectar oportunidades en la marca, publicidad pagada y el funnel de conversión. Recibes hallazgos prioritarios y recomendaciones claras para definir los próximos pasos.",
    context: "Una revisión rápida y estructurada del ecosistema digital de la marca. Analizamos sus principales puntos de contacto y entregamos una mirada externa que permite detectar brechas, oportunidades y prioridades de acción.",
    includesIntro: "Incluye",
    includes: ["Reunión inicial de 30 minutos para comprender la necesidad.", "Hasta 2 horas de análisis especializado.", "Análisis de la presencia de la marca y sus competidores en buscadores.", "Revisión de anuncios pagados en Meta Ads.", "Análisis del interés de búsqueda por los productos o servicios de la categoría.", "Evaluación del funnel de conversión de la marca.", "Revisión comparativa del funnel de conversión de la competencia.", "Reunión de entrega y PDF con el análisis realizado."] },
  { id: "performance", name: "Performance Marketing", tag: "Meta · Google Ads",
    short: "Planificamos, implementamos y optimizamos campañas en Meta y Google Ads para mejorar la eficiencia de la inversión, medir conversiones y convertir los datos en decisiones accionables.",
    context: "Gestionamos el ciclo completo de la estrategia de medios pagados: desde la planificación y la configuración técnica hasta la optimización continua. El foco está en controlar la inversión, medir el rendimiento y mejorar los resultados de manera sostenida.",
    includesIntro: "Incluye",
    includes: ["Análisis de la estrategia digital pagada.", "Desarrollo de la estrategia de medios y definición de KPIs.", "Creación del plan de medios.", "Estimación y optimización del presupuesto.", "Configuración de Meta Ads y Google Ads.", "Configuración y validación de eventos de conversión.", "Implementación y optimización de campañas digitales.", "Optimización orientada a mejorar costos y eficiencia.", "Monitoreo periódico de resultados.", "Uso de IA para apoyar el análisis y la optimización.", "Automatización de tareas operativas y repetitivas.", "Reportes mensuales con análisis y comentarios.", "Dashboard mensual de seguimiento.", "Reuniones de coordinación con el equipo de marketing.", "Análisis del funnel de conversión y recomendaciones de mejora."] },
  { id: "growth", name: "Growth Marketing", tag: "Todo el funnel",
    short: "Integramos performance, analítica, experiencia web y experimentación para detectar oportunidades en todo el funnel y convertirlas en mejoras medibles de adquisición y conversión.",
    context: "Ampliamos la gestión de Performance Marketing hacia todo el recorrido del cliente. Conectamos medios, sitio web, contenido, ventas y producto para priorizar oportunidades y ejecutar pruebas que impulsen el crecimiento.",
    includesIntro: "Incluye todo lo contemplado en Performance Marketing, más:",
    includes: ["Análisis integral del funnel.", "Priorización de oportunidades según impacto y esfuerzo.", "Definición de funnels y seguimiento de KPIs.", "Evaluación de la experiencia web y recomendaciones de UX orientadas a la conversión.", "Desarrollo y optimización de landing pages.", "Laboratorio de pruebas para anuncios, landings, campañas y segmentaciones.", "A/B testing y experimentación para identificar oportunidades de crecimiento.", "Automatizaciones de contenido y activación de campañas nuevas o renovadas.", "Estrategias de lead nurturing.", "Acciones orientadas a mejorar la tasa de cierre de los leads generados.", "Dashboard de seguimiento con información actualizada.", "Coordinación con los equipos de ventas, producto, desarrollo web y diseño.", "Pruebas comunicacionales junto al equipo de diseño.", "Análisis del comportamiento y la navegación de los usuarios en el sitio web.", "Incorporación de asistentes de IA.", "Automatización de solicitudes y seguimiento de reseñas para fortalecer la reputación digital."] },
  { id: "pro", name: "Growth Marketing Pro", tag: "CRM · Automatización",
    short: "Sumamos CRM, automatizaciones y lead nurturing a la estrategia de growth para conectar marketing y ventas, ordenar la gestión comercial y mejorar el seguimiento de cada oportunidad.",
    context: "Conectamos la estrategia de Growth Marketing con la operación comercial. Implementamos y optimizamos el CRM para que cada lead tenga un flujo de seguimiento claro, medible y automatizado desde su ingreso hasta su gestión por ventas.",
    includesIntro: "Incluye todo lo contemplado en Growth Marketing, más:",
    includes: ["Configuración inicial del CRM.", "Creación de automatizaciones en el CRM.", "Diseño y ajuste del funnel comercial dentro del CRM.", "Conexión del CRM con las plataformas y herramientas necesarias.", "Creación de flujos de integración mediante Zapier.", "Monitoreo de los leads dentro del CRM.", "Reuniones de coordinación con el equipo encargado de gestionar los leads.", "Optimización de flujos a partir de resultados y feedback.", "Creación de procesos de lead nurturing.", "Desarrollo de nuevos flujos conectados con el CRM."] },
];

const APPROACH = "En Órbita Growth creemos que tu marca merece un solo equipo que vea, entienda y sea dueño de todo tu camino al cliente — desde el primer anuncio hasta la venta cerrada. Sin fricciones, sin traspasos, sin que nadie se lave las manos. Solo crecimiento, con un equipo que conoce tu negocio de punta a punta.";

const PHASES = [
  { n: "01", name: "Órbita Scan", eyebrow: "Planificación / Diagnóstico",
    intro: "Todos los cohetes se revisan antes de ser lanzados al espacio, en Orbita Scan analizamos todo para que tu próximo lanzamiento sea un éxito.",
    text: "Análisis inicial de la marca (presencia en buscadores, anuncios de la competencia, interés de mercado en la categoría, y cómo se ve hoy su funnel de conversión frente al de sus competidores). A partir de ese diagnóstico, se profundiza con un workshop estratégico y acceso a las plataformas de pago, para entender la estrategia actual y así construir una propuesta de estrategia y plan de medios ajustado a sus objetivos reales, no a un plan genérico." },
  { n: "02", name: "Órbita Launch", eyebrow: "Puesta en marcha",
    intro: "En Órbita Launch planificamos y configuramos cada aspecto de la estrategia para asegurar un gran lanzamiento.",
    text: "Puesta en marcha de la estrategia definida en la fase anterior. Incluye la configuración técnica de las plataformas digitales de pago, el marcaje correcto de eventos de conversión, y la implementación de las campañas. Según el alcance del servicio contratado, también puede incluir trabajo sobre la experiencia web (landing pages, recomendaciones de UX orientadas a conversión) y la configuración de flujos de CRM y automatizaciones para la gestión de leads." },
  { n: "03", name: "Órbita Science", eyebrow: "Ciclo de experimentos",
    intro: "Una vez que obtenemos los primeros datos, hacemos los ajustes necesarios al cohete en Orbita Science para que cada vez lleguemos más alto.",
    text: "Se identifican problemas u oportunidades concretas, se generan hipótesis, proponen y ejecutan experimentos (con un mínimo de un mes de implementación para tener datos confiables), y se analizan los resultados junto con la actividad del cliente en sus plataformas. Cada ciclo cierra con una presentación de resultados, conclusiones y la definición de los próximos experimentos." },
  { n: "04", name: "Órbita Ascent", eyebrow: "Resultados / Escalamiento",
    intro: "Analizamos hasta dónde y cómo llegamos, para ir en la búsqueda de nuevas alturas.",
    text: "Se presentan los resultados y aprendizajes obtenidos frente a los objetivos definidos en Órbita Scan, para entender las claves del éxito e identificar qué acciones escalar. Con esta información se define el margen de crecimiento y se priorizan, junto al cliente, los próximos pasos de la estrategia digital según su impacto y esfuerzo." },
  { n: "05", name: "Órbita", eyebrow: "Órbita estable",
    intro: "Logramos llegar a la órbita, manteniendo un volumen estable de resultados y aprendizaje constante.",
    text: "La estrategia alcanza su órbita: genera resultados estables mes a mes y se convierte en un aporte relevante para los resultados comerciales de la marca. Se mantienen el monitoreo y la mejora continua para sostener ese nivel y seguir aprendiendo." },
];

const TECH = "Combinamos distintas plataformas digitales de pago para la ejecución de campañas, herramientas de medición para asegurar que cada interacción quede registrada correctamente, y herramientas de análisis de comportamiento para entender cómo los usuarios navegan en el sitio. El CRM y automatizaciones conectan la pauta digital con la gestión comercial, evitando que se pierda algún lead en el camino y permitiendo una mayor trazabilidad de los resultados. Además, contamos con herramientas que agilizan la gestión de nuestras plataformas publicitarias, e integramos inteligencia artificial de forma transversal para ganar velocidad y precisión en cada etapa. Esta combinación nos permite trabajar con una mirada 360°, integrando la información de todos los canales en vez de optimizarlos de forma aislada.";
const METRICS = "Medimos el desempeño desde dos ángulos complementarios: los indicadores propios de cada plataforma de pauta (comportamiento de campañas, costos y eficiencia de la inversión) y los indicadores del negocio del cliente, como la tasa de cierre de los leads generados. Esta mirada conjunta nos permite conectar lo que ocurre en las plataformas digitales con lo que realmente se traduce en resultados para el negocio del cliente.";

const ROBOT = {
  saludo: "Hola, soy Cosmos. Si quieres, te acompaño en el recorrido: búscame en Guía.",
  hero: "Hola, soy Cosmos. Arrastra el universo y pasa el cursor por las constelaciones: son los resultados con los que alcanzamos las estrellas.",
  servicios: "Elige un planeta para ver cada servicio.",
  casos: "Cada estrella de la constelación simboliza un logro y representa el éxito alcanzado en una métrica específica.",
  enfoque: "Sigue bajando y recorremos la trayectoria: Scan, Launch, Science, Ascent y Órbita.",
  clientes: "¡Hola! Ellos ya viajan con nosotros.",
  hablemos: "¿Creamos el universo de tu marca? Escríbenos y envío la señal.",
  encuesta: "Cuatro preguntas y te digo por qué órbita empezar.",
  enviado: "Señal enviada. Te escribimos pronto.",
};

const NAV = ["Qué hacemos", "Portafolio", "Enfoque", "Hablemos"];
const NAV_IDS = ["que-hacemos", "portafolio", "enfoque", "hablemos"];

const CLIENTS = [
  ["Clínica Alemana Valdivia", "trim/clinica-alemana-valdivia-v2.webp", 87],
  ["Clínica Alemana Temuco", "trim/clinica-alemana-temuco.webp", 80],
  ["Clínica Colonial", "trim/clinica-colonial-v2.webp", 109],
  ["Clínica Dental Cumbre", "trim/clinica-dental-cumbre.webp", 94],
  ["Andes Salud", "trim/andes-salud-blanco.webp", 147],
  ["Clínica Universidad de los Andes", "trim/clinica-uandes.webp", 110],
  ["Centro de Salud USS", "trim/centro-salud-uss.webp", 158],
  ["Clínica Las Condes", "trim/clinica-las-condes.webp", 142],
  ["Seguros CLC", "trim/seguros-clc.webp", 172],
  ["SmartGluco Tech", "trim/smartgluco-tech.webp", 130],
  ["Sura", "trim/sura.webp", 129],
  ["Seguros La Araucana", "trim/seguros-la-araucana-v2.webp", 128],
];

export const ORBITA = { CASES, SERVICES, APPROACH, PHASES, TECH, METRICS, ROBOT, NAV, NAV_IDS, CLIENTS, fmtStat };
