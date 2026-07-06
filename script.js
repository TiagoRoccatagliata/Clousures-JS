/* ============================================================
   Director de escenas — Closures en JS (y por qué la IA los necesita)
   →  avanzar un paso        ←  retroceder (reversa exacta)
   H  mostrar / ocultar el HUD

   Cada paso es una fábrica que devuelve un gsap.timeline pausado,
   construido recién al reproducirse (lazy) para que las mediciones
   de flechas, vuelos y zooms sean correctas. Retroceder = reverse().
   ============================================================ */

// ---------- Estado numérico animable (reversible) ----------
const estado = { contador: 0, otro: 0, global: 0 };

// ---------- Helpers de selección ----------
const $ = (sel) => document.querySelector(sel);

function lineas(bloque, desde, hasta = desde) {
  return [...document.querySelectorAll(`${bloque} .linea`)].filter((l) => {
    const n = +l.dataset.l;
    return n >= desde && n <= hasta;
  });
}

// ============================================================
// LÓGICA DE APARICIÓN DEL CÓDIGO (tipeo)
// ============================================================
const D = 0.45;

function charify(codeEl) {
  const walker = document.createTreeWalker(codeEl, NodeFilter.SHOW_TEXT);
  const nodos = [];
  while (walker.nextNode()) nodos.push(walker.currentNode);
  nodos.forEach((n) => {
    const frag = document.createDocumentFragment();
    for (const ch of n.textContent) {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = ch;
      frag.appendChild(s);
    }
    n.replaceWith(frag);
  });
}

function tipearLineas(tl, els, pos, velocidad = 0.022) {
  els.forEach((linea, i) => {
    const chars = linea.querySelectorAll(".ch");
    tl.to(linea, { autoAlpha: 1, x: 0, duration: 0.1 }, i === 0 ? pos : ">");
    if (chars.length) {
      tl.to(chars, { autoAlpha: 1, duration: 0.001, stagger: velocidad }, ">");
    }
  });
}

// ============================================================
// LÓGICA DE MOVIMIENTO EN LA MEMORIA
// ============================================================
function aparecer(tl, sel, pos, extra = {}) {
  return tl.to(sel, { autoAlpha: 1, y: 0, scale: 1, duration: D, ease: "power2.out", ...extra }, pos);
}

function desaparecer(tl, sel, pos) {
  return tl.to(sel, { autoAlpha: 0, y: -12, duration: 0.35, ease: "power2.in" }, pos);
}

function pulso(tl, sel, pos) {
  return tl.to(sel, { scale: 1.07, duration: 0.16, yoyo: true, repeat: 1 }, pos);
}

function resaltarLinea(tl, els, pos) {
  return tl.to(
    els,
    { backgroundColor: "rgba(97, 175, 239, 0.14)", duration: 0.3, yoyo: true, repeat: 1, repeatDelay: 0.5 },
    pos
  );
}

function intercambiar(tl, deSel, aSel, pos) {
  tl.to(deSel, { autoAlpha: 0, duration: 0.3 }, pos);
  tl.to(aSel, { autoAlpha: 1, duration: 0.3 }, "<");
  return tl;
}

function contar(tl, clave, hasta, elValor, pos) {
  return tl.to(
    estado,
    { [clave]: hasta, duration: 0.5, snap: clave, onUpdate: () => (elValor.textContent = estado[clave]) },
    pos
  );
}

// ============================================================
// NARRACIÓN (la "voz" del video)
// ============================================================
function narrar(tl, n, pos = 0) {
  const anterior = $(`.nar[data-n="${n - 1}"]`);
  const actual = $(`.nar[data-n="${n}"]`);
  if (anterior) tl.to(anterior, { autoAlpha: 0, y: 8, duration: 0.3 }, pos);
  if (actual) tl.to(actual, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" }, anterior ? "<+0.15" : pos);
  return tl;
}

// ============================================================
// TARJETAS DE CONCEPTO (escenas intermedias)
// ============================================================
function abrirTarjeta(tl, id, pos = 0) {
  tl.to(`#${id}`, { autoAlpha: 1, duration: 0.35 }, pos);
  tl.fromTo(`#${id} .tarjeta-inner`, { scale: 0.92, y: 18 }, { scale: 1, y: 0, duration: 0.55, ease: "back.out(1.5)" }, "<");
  tl.to(`#${id} .t-el`, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.14, ease: "power2.out" }, "<+0.15");
  return tl;
}

function cerrarTarjeta(tl, id, pos = 0) {
  tl.to(`#${id} .tarjeta-inner`, { scale: 0.94, y: -10, autoAlpha: 0, duration: 0.4, ease: "power2.in" }, pos);
  tl.to(`#${id}`, { autoAlpha: 0, duration: 0.3 }, "<+0.1");
  return tl;
}

// ============================================================
// CÁMARA VIRTUAL
// ============================================================
function sacudir(tl, sel, pos) {
  return tl.to(sel, { x: 6, duration: 0.06, yoyo: true, repeat: 5 }, pos);
}

function revelarQuiz(tl, id, pos = 0) {
  tl.to(`#${id} .opcion:not(.correcta)`, { autoAlpha: 0.35, scale: 0.95, duration: 0.35 }, pos);
  tl.to(`#${id} .correcta`, {
    borderColor: "#98c379",
    color: "#98c379",
    boxShadow: "0 0 18px rgba(152,195,121,0.35)",
    scale: 1.08,
    duration: 0.4,
    ease: "back.out(2)",
  }, "<");
  cerrarTarjeta(tl, id, "+=1.3");
  return tl;
}

function camaraProps() {
  return {
    s: gsap.getProperty("#camara", "scaleX") || 1,
    x: gsap.getProperty("#camara", "x") || 0,
    y: gsap.getProperty("#camara", "y") || 0,
  };
}

// Punto de un elemento en coordenadas SIN transformar de la cámara.
// lado: 'centro' | 'der' | 'izq'
function punto(sel, lado = "centro") {
  const el = typeof sel === "string" ? $(sel) : sel;
  const r = el.getBoundingClientRect();
  const { s, x, y } = camaraProps();
  const px = lado === "der" ? r.right : lado === "izq" ? r.left : r.left + r.width / 2;
  const py = r.top + r.height / 2;
  return { x: (px - x) / s, y: (py - y) / s };
}

function zoomA(tl, sel, escala, pos) {
  const c = punto(sel);
  return tl.to(
    "#camara",
    {
      scale: escala,
      x: window.innerWidth / 2 - escala * c.x,
      y: window.innerHeight / 2 - escala * c.y,
      duration: 0.9,
      ease: "power2.inOut",
    },
    pos
  );
}

function zoomReset(tl, pos) {
  return tl.to("#camara", { scale: 1, x: 0, y: 0, duration: 0.8, ease: "power2.inOut" }, pos);
}

// ============================================================
// FLECHAS (código → memoria) — se dibujan y se desvanecen
// ============================================================
const SVGNS = "http://www.w3.org/2000/svg";

function flecha(tl, origenSel, destinoSel, pos, comba = 0.18) {
  const svg = $("#flechas");
  const o = punto(origenSel, "der");
  const d = punto(destinoSel, "izq");
  o.x += 6; d.x -= 8;

  const mx = (o.x + d.x) / 2, my = (o.y + d.y) / 2;
  const dx = d.x - o.x, dy = d.y - o.y;
  const cx = mx - dy * comba, cy = my + dx * comba;

  const cuerpo = document.createElementNS(SVGNS, "path");
  cuerpo.setAttribute("d", `M ${o.x} ${o.y} Q ${cx} ${cy} ${d.x} ${d.y}`);
  svg.appendChild(cuerpo);

  // punta: dos trazos según la tangente de llegada
  const ang = Math.atan2(d.y - cy, d.x - cx);
  const L = 11, a1 = ang + 2.6, a2 = ang - 2.6;
  const punta = document.createElementNS(SVGNS, "path");
  punta.setAttribute(
    "d",
    `M ${d.x + Math.cos(a1) * L} ${d.y + Math.sin(a1) * L} L ${d.x} ${d.y} L ${d.x + Math.cos(a2) * L} ${d.y + Math.sin(a2) * L}`
  );
  svg.appendChild(punta);

  const len = cuerpo.getTotalLength();
  gsap.set(cuerpo, { strokeDasharray: len, strokeDashoffset: len, autoAlpha: 0 });
  gsap.set(punta, { autoAlpha: 0 });

  tl.to(cuerpo, { autoAlpha: 1, duration: 0.05 }, pos);
  tl.to(cuerpo, { strokeDashoffset: 0, duration: 0.65, ease: "power2.out" }, "<");
  tl.to(punta, { autoAlpha: 1, duration: 0.15 }, ">-0.1");
  // la flecha guía y después se retira sola
  tl.to([cuerpo, punta], { autoAlpha: 0, duration: 0.35 }, "+=1.4");
  return tl;
}

// ============================================================
// VUELO en arco de un chip (variable en tránsito)
// ============================================================
function vuelo(tl, chipSel, origenSel, destinoSel, pos) {
  const a = punto(origenSel);
  const b = punto(destinoSel);
  gsap.set(chipSel, { x: a.x, y: a.y, xPercent: -50, yPercent: -50, autoAlpha: 0, scale: 0.7 });
  tl.to(chipSel, { autoAlpha: 1, scale: 1, duration: 0.2 }, pos);
  tl.to(chipSel, { x: b.x, duration: 0.95, ease: "power1.inOut" }, ">");
  tl.to(chipSel, { y: b.y, duration: 0.95, ease: "back.in(1.1)" }, "<");
  tl.to(chipSel, { autoAlpha: 0, scale: 0.5, duration: 0.2 }, ">-0.08");
  return tl;
}

// ============================================================
// PASOS (13) — guion corto: ~2:30 a 3:00 de video
// ============================================================
const pasos = [

  // Paso 1 — Intro
  () => {
    const tl = gsap.timeline({ paused: true });
    aparecer(tl, ".intro-eyebrow", 0);
    tl.to(".tch", { autoAlpha: 1, y: 0, rotate: 0, duration: 0.6, stagger: 0.06, ease: "back.out(1.7)" }, "-=0.2");
    tl.to(".intro-linea", { scaleX: 1, duration: 0.5, ease: "power3.out" }, "-=0.3");
    aparecer(tl, ".intro-sub", "-=0.15");
    return tl;
  },

  // Paso 2 — Sale la intro: presentación del set
  () => {
    const tl = gsap.timeline({ paused: true });
    tl.to("#intro", { yPercent: -100, duration: 0.9, ease: "power3.inOut" });
    tl.set("#intro", { display: "none" });
    narrar(tl, 1, "-=0.2");
    tl.fromTo("#tag-codigo", { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(1.6)" }, "<");
    tl.fromTo("#tag-memoria", { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(1.6)" }, "<+0.15");
    tl.to("#tag-codigo, #tag-memoria", { autoAlpha: 0, scale: 0.9, duration: 0.4 }, "+=1.6");
    return tl;
  },

  // Paso 3 — EL PROBLEMA: una global que todos tocan
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 2, 0);
    tipearLineas(tl, lineas("#codigo-problema", 1, 8), "<");
    aparecer(tl, "#caja-problema", "-=0.1");
    aparecer(tl, "#b-global");
    flecha(tl, lineas("#codigo-problema", 1)[0], "#b-global", "<");
    return tl;
  },

  // Paso 4 — El bug: dos funciones pisando la MISMA memoria
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 3, 0);
    tipearLineas(tl, lineas("#codigo-problema", 10, 12), "<");
    flecha(tl, lineas("#codigo-problema", 4)[0], "#b-global", ">", 0.12);
    flecha(tl, lineas("#codigo-problema", 7)[0], "#b-global", "<+0.25", 0.28);
    contar(tl, "global", 3, $("#val-global"), "<+0.3");
    tl.to("#val-global", { color: "#e06c75", duration: 0.3 }, "<+0.3");
    tl.to("#caja-problema", { borderColor: "rgba(224,108,117,0.7)", duration: 0.3 }, "<");
    sacudir(tl, "#caja-problema", "<");
    return tl;
  },

  // Paso 5 — Transición: llega la mochila
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 4, 0);
    desaparecer(tl, "#codigo-problema", "<");
    desaparecer(tl, "#memoria-cap0", "<");
    tl.set("#codigo-problema", { display: "none" });
    tl.set("#memoria-cap0", { display: "none" });
    tl.set("#codigo-contador", { display: "block" });
    tl.set("#memoria-cap1", { display: "flex" });
    intercambiar(tl, "#titulo-0", "#titulo-1", "<");
    return tl;
  },

  // Paso 6 — Definición: la función queda registrada
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 5, 0);
    tipearLineas(tl, lineas("#codigo-contador", 1, 7), "<");
    aparecer(tl, "#env-global", "-=0.1");
    aparecer(tl, "#b-crear");
    flecha(tl, lineas("#codigo-contador", 1)[0], "#b-crear", "<");
    return tl;
  },

  // Paso 7 — Llamada: frame en el Call Stack
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 6, 0);
    tipearLineas(tl, lineas("#codigo-contador", 9), "<");
    aparecer(tl, "#stack", "-=0.1");
    aparecer(tl, "#frame-crear", "-=0.1", { ease: "back.out(1.5)" });
    flecha(tl, lineas("#codigo-contador", 9)[0], "#frame-crear", "<");
    zoomA(tl, "#stack", 1.28, ">");
    zoomReset(tl, "+=0.9");
    return tl;
  },

  // Paso 8 — Retorno: contador VUELA a la mochila 🎒
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 7, 0);
    zoomA(tl, "#memoria-cap1", 1.18, "<");
    tl.to("#frame-crear .local", { color: "#c678dd", duration: 0.35 }, "-=0.4");
    aparecer(tl, "#b-incrementar", ">");
    vuelo(tl, "#volador-1", "#frame-crear .local", "#mochila-1", ">");
    desaparecer(tl, "#frame-crear", "<+0.3");
    tl.fromTo("#mochila-1", { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "back.out(1.8)" }, ">-0.05");
    aparecer(tl, "#tag-closure", ">");
    zoomReset(tl, "+=0.5");
    return tl;
  },

  // Paso 9 — TARJETA: definición de closure
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 8, 0);
    abrirTarjeta(tl, "tarjeta-def", "<");
    return tl;
  },

  // Paso 10 — incrementar() 1ª vez: 0 → 1
  () => {
    const tl = gsap.timeline({ paused: true });
    cerrarTarjeta(tl, "tarjeta-def", 0);
    narrar(tl, 9, "<+0.2");
    tipearLineas(tl, lineas("#codigo-contador", 10), "<");
    aparecer(tl, "#frame-inc", "-=0.1", { ease: "back.out(1.5)" });
    zoomA(tl, "#mochila-1", 1.6, ">");
    pulso(tl, "#mochila-1", ">-0.2");
    contar(tl, "contador", 1, $("#val-contador"), ">");
    zoomReset(tl, "+=0.35");
    desaparecer(tl, "#frame-inc", "<");
    aparecer(tl, "#log-1", ">-0.2");
    return tl;
  },

  // Paso 11 — QUIZ 1: ¿qué imprime la segunda llamada?
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 10, 0);
    abrirTarjeta(tl, "quiz-1", "<");
    return tl;
  },

  // Paso 12 — Revelación + incrementar() 2ª vez: 1 → 2
  () => {
    const tl = gsap.timeline({ paused: true });
    revelarQuiz(tl, "quiz-1", 0);
    narrar(tl, 11, "<+0.3");
    tipearLineas(tl, lineas("#codigo-contador", 11), "<");
    aparecer(tl, "#frame-inc", "-=0.1", { ease: "back.out(1.5)" });
    pulso(tl, "#mochila-1", ">");
    contar(tl, "contador", 2, $("#val-contador"), ">-0.15");
    desaparecer(tl, "#frame-inc", "+=0.15");
    aparecer(tl, "#log-2", "-=0.1");
    return tl;
  },

  // Paso 13 — Otra instancia: segundo vuelo, mochila NUEVA
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 12, 0);
    tipearLineas(tl, lineas("#codigo-contador", 13), "<");
    aparecer(tl, "#frame-crear2", "-=0.1", { ease: "back.out(1.5)" });
    zoomA(tl, "#memoria-cap1", 1.18, ">");
    aparecer(tl, "#b-otro", ">-0.3");
    vuelo(tl, "#volador-2", "#frame-crear2 .local", "#mochila-2", ">");
    desaparecer(tl, "#frame-crear2", "<+0.3");
    tl.fromTo("#mochila-2", { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "back.out(1.8)" }, ">-0.05");
    zoomReset(tl, "+=0.4");
    return tl;
  },

  // Paso 14 — QUIZ 2: ¿otro() imprime 1 o 3?
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 13, 0);
    abrirTarjeta(tl, "quiz-2", "<");
    return tl;
  },

  // Paso 15 — Revelación + otro() devuelve 1 (con paneo)
  () => {
    const tl = gsap.timeline({ paused: true });
    revelarQuiz(tl, "quiz-2", 0);
    narrar(tl, 14, "<+0.3");
    tipearLineas(tl, lineas("#codigo-contador", 14), "<");
    zoomA(tl, "#mochila-2", 1.6, ">");
    pulso(tl, "#mochila-2", ">-0.2");
    contar(tl, "otro", 1, $("#val-otro"), ">");
    zoomA(tl, "#mochila-1", 1.6, "+=0.4"); // paneo: la primera sigue en 2
    pulso(tl, "#mochila-1", ">");
    zoomReset(tl, "+=0.35");
    aparecer(tl, "#log-3", ">-0.3");
    return tl;
  },

  // Paso 16 — TARJETA: dónde los usás todos los días
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 15, 0);
    abrirTarjeta(tl, "tarjeta-usos", "<");
    tl.to(".chip", { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.13, ease: "back.out(1.5)" }, "<+0.5");
    tl.to(".chip.destacada", {
      borderColor: "#c678dd",
      color: "#e8eaee",
      boxShadow: "0 0 18px rgba(198,120,221,0.35)",
      scale: 1.06,
      duration: 0.4,
    }, "+=0.4");
    return tl;
  },

  // Paso 17 — Transición al caso real: chats con IA
  () => {
    const tl = gsap.timeline({ paused: true });
    cerrarTarjeta(tl, "tarjeta-usos", 0);
    narrar(tl, 16, "<+0.2");
    desaparecer(tl, "#codigo-contador", "<");
    desaparecer(tl, "#memoria-cap1", "<");
    desaparecer(tl, "#consola", "<");
    tl.set("#codigo-contador", { display: "none" });
    tl.set("#memoria-cap1", { display: "none" });
    tl.set("#consola", { display: "none" });
    tl.set("#codigo-chat", { display: "block" });
    tl.set("#memoria-cap2", { display: "flex" });
    intercambiar(tl, "#titulo-1", "#titulo-2", "<");
    aparecer(tl, ".cap2-titulo");
    tipearLineas(tl, lineas("#codigo-chat", 1, 18), "-=0.2", 0.004);
    return tl;
  },

  // Paso 18 — Dos sesiones = dos mochilas
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 17, 0);
    tipearLineas(tl, lineas("#codigo-chat", 20), "<");
    aparecer(tl, "#sesion-a", "-=0.1", { ease: "back.out(1.4)" });
    flecha(tl, lineas("#codigo-chat", 20)[0], "#sesion-a", "<");
    tipearLineas(tl, lineas("#codigo-chat", 21), ">");
    aparecer(tl, "#sesion-b", "-=0.1", { ease: "back.out(1.4)" });
    flecha(tl, lineas("#codigo-chat", 21)[0], "#sesion-b", "<");
    return tl;
  },

  // Paso 19 — sendMessage en A: SOLO cambia la mochila A
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 18, 0);
    tipearLineas(tl, lineas("#codigo-chat", 23), "<");
    resaltarLinea(tl, lineas("#codigo-chat", 6, 12), "-=0.2");
    zoomA(tl, "#sesion-a", 1.35, "<");
    pulso(tl, "#sesion-a .mochila", ">-0.3");
    intercambiar(tl, "#histA-0", "#histA-1", ">");
    intercambiar(tl, "#abortA-null", "#abortA-activo", "+=0.15");
    zoomReset(tl, "+=0.4");
    return tl;
  },

  // Paso 20 — sendMessage en B: la otra ni se entera
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 19, 0);
    tipearLineas(tl, lineas("#codigo-chat", 24), "<");
    zoomA(tl, "#sesion-b", 1.35, "<");
    pulso(tl, "#sesion-b .mochila", ">-0.3");
    intercambiar(tl, "#histB-0", "#histB-1", ">");
    intercambiar(tl, "#abortB-null", "#abortB-activo", "+=0.15");
    zoomReset(tl, "+=0.4");
    pulso(tl, "#sesion-a", ">-0.2"); // A sigue con "Hola": intacta
    return tl;
  },

  // Paso 21 — Detener: el botón recuerda SU AbortController
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 20, 0);
    tipearLineas(tl, lineas("#codigo-chat", 25), "<");
    resaltarLinea(tl, lineas("#codigo-chat", 14, 16), "-=0.2");
    zoomA(tl, "#sesion-a", 1.35, "<");
    tl.to("#detener-a", { scale: 0.9, duration: 0.12, yoyo: true, repeat: 1 }, ">-0.2");
    intercambiar(tl, "#abortA-activo", "#abortA-abortado", "+=0.15");
    zoomReset(tl, "+=0.4");
    pulso(tl, "#sesion-b", ">-0.2"); // la sesión B sigue intacta
    return tl;
  },

  // Paso 22 — El precio: el Garbage Collector (nivel PRO)
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 21, 0);
    tl.to("#sesion-a", { autoAlpha: 0.35, filter: "grayscale(1)", duration: 0.9, ease: "power2.inOut" }, "<+0.4");
    aparecer(tl, "#tag-gc", ">-0.2");
    pulso(tl, "#sesion-b", "+=0.3");
    return tl;
  },

  // Paso 23 — TARJETA recap: en 3 ideas
  () => {
    const tl = gsap.timeline({ paused: true });
    narrar(tl, 22, 0);
    abrirTarjeta(tl, "tarjeta-recap", "<");
    return tl;
  },

  // Paso 24 — Cierre
  () => {
    const tl = gsap.timeline({ paused: true });
    cerrarTarjeta(tl, "tarjeta-recap", 0);
    aparecer(tl, "#cierre", "<+0.3", { duration: 0.8 });
    return tl;
  },

  // Paso 25 — Outro: CTA y próximo episodio
  () => {
    const tl = gsap.timeline({ paused: true });
    tl.to("#outro", { yPercent: 0, duration: 1, ease: "power3.inOut" });
    tl.to(".o-el", { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.16, ease: "back.out(1.4)" }, "-=0.3");
    return tl;
  },
];

// ============================================================
// MOTOR DEL DIRECTOR
// ============================================================
let pasoActual = 0;
let bloqueado = false;
const timelines = [];

const hud = $("#hud");
const hudN = $("#hud-n");
$("#hud-total").textContent = pasos.length;

function actualizarHUD() {
  hudN.textContent = pasoActual;
}

function desbloquear() {
  bloqueado = false;
}

function avanzar() {
  if (bloqueado || pasoActual >= pasos.length) return;
  bloqueado = true;

  let tl = timelines[pasoActual];
  if (!tl) {
    tl = pasos[pasoActual]();
    timelines[pasoActual] = tl;
  }
  tl.eventCallback("onComplete", desbloquear);
  tl.eventCallback("onReverseComplete", desbloquear);
  tl.play(0);

  pasoActual++;
  actualizarHUD();
}

function retroceder() {
  if (bloqueado || pasoActual <= 0) return;
  bloqueado = true;

  pasoActual--;
  timelines[pasoActual].reverse();
  actualizarHUD();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") {
    e.preventDefault();
    avanzar();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    retroceder();
  } else if (e.key.toLowerCase() === "h") {
    hud.style.display = hud.style.display === "none" ? "flex" : "none";
  } else if (e.key.toLowerCase() === "g") {
    const zs = $("#zonas-seguras");
    zs.style.display = zs.style.display === "block" ? "none" : "block";
  }
});

// ============================================================
// ESTADO INICIAL
// ============================================================
function init() {
  // Modo SHORT (9:16): ?modo=short apila los paneles y agranda lo importante
  const params = new URLSearchParams(location.search);
  if (params.get("modo") === "short") {
    document.body.classList.add("modo-short");
    document.documentElement.style.fontSize = "14px";
    // ?nar=150 sube la narración por encima de la zona de caption de TikTok
    const nar = parseInt(params.get("nar"), 10);
    if (nar > 0) document.body.style.setProperty("--nar-abajo", nar + "px");
  }

  document.querySelectorAll(".linea code.language-javascript").forEach((el) => {
    hljs.highlightElement(el);
    charify(el);
  });

  gsap.set("#camara", { transformOrigin: "0 0" });
  gsap.set(".linea", { autoAlpha: 0, x: -10 });
  gsap.set(".ch", { autoAlpha: 0 });
  gsap.set("[data-anim]", { autoAlpha: 0, y: 14 });
  gsap.set(".valor-swap .v:not(:first-child)", { autoAlpha: 0 });
  gsap.set(".tch", { autoAlpha: 0, y: 60, rotate: 6 });
  gsap.set(".intro-linea", { scaleX: 0 });
  gsap.set(".nar", { autoAlpha: 0, y: 8 });
  gsap.set(".tarjeta", { autoAlpha: 0 });
  gsap.set(".t-el", { autoAlpha: 0, y: 12 });
  gsap.set(".chip", { autoAlpha: 0, y: 14, scale: 0.9 });
  gsap.set("#outro", { yPercent: 100 });
  gsap.set(".o-el", { autoAlpha: 0, y: 24 });

  actualizarHUD();

  // Fast-forward: ?ir=N salta instantáneamente al final del paso N.
  // Ideal para retomas y para grabar segmentos sueltos (modo SHORT).
  const ir = parseInt(params.get("ir"), 10);
  if (ir > 0) {
    const hasta = Math.min(ir, pasos.length);
    for (let i = 0; i < hasta; i++) {
      const tl = pasos[i]();
      timelines[i] = tl;
      tl.progress(1); // aplica el estado final (sin suprimir onUpdate: los contadores escriben el DOM)
    }
    pasoActual = hasta;
    actualizarHUD();
  }
}

// Esperar a las fuentes: las mediciones de vuelos/flechas dependen del layout final
function arrancar() {
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(init);
  } else {
    init();
  }
}

document.addEventListener("DOMContentLoaded", arrancar);