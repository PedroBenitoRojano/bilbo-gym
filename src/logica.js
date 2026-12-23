// Estado de la app y lo que necesitan las pantallas. La progresión, la rutina y la fusión son módulos puros aparte.
import { Store } from "./store.js";
import { ciclos, aprender, proponer, pesoVecino, inicioCiclo, REPS_CORTE } from "./progresion.js";
import { rutinas, rutinaDeHoy } from "./rutina.js";
import { clave, traerCopia } from "./fusion.js";
import { CATALOGO, ALIAS } from "./ejercicios.js";

export { REPS_CORTE };

/* ============================================================ datos */
const KEY = "bilbo-data-v1", PKEY = "bilbo-prefs-v1";
const leer = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const PREFS = () => ({ atleta: "yo", atletas: ["yo"], plans: {}, nextStart: {}, pc: {}, saltos: {} });
const VACIO = () => ({ ejercicios: [], sesiones: [] });

// Estado compartido: las pantallas leen S.DB y S.P y llaman a cambiado() tras tocarlo.
export const S = { DB: leer(KEY, null) || VACIO(), P: { ...PREFS(), ...leer(PKEY, {}) } };

const oyentes = new Set();
export const suscribir = (f) => { oyentes.add(f); return () => oyentes.delete(f); };
export const cambiado = () => oyentes.forEach((f) => f());

function guardarLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S.DB));
    localStorage.setItem(PKEY, JSON.stringify(S.P));
    return true;
  } catch { return false; }
}
// Guarda en el móvil al momento y avisa a la nube, si la hay, de que hay ajustes por subir.
export function save() {
  const ok = guardarLocal();
  Store.ajustesCambiados();
  return ok;
}

/* ============================================================ formato */
const num = (n, dec) => String(Math.round(n * 10 ** dec) / 10 ** dec).replace(".", ",");
export const fmt = (n) => (n == null ? "" : num(n, 2));   // pesos: 1,25 se ve 1,25
export const fmt1 = (n) => (n == null ? "" : num(n, 1));  // 1RM: un decimal sobra
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const aISO = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
export const todayISO = () => aISO(new Date());
export const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const MESES_LARGOS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const partes = (iso) => iso.split("-").map(Number);
export const fDate = (iso, conAno) => { const [y, m, d] = partes(iso); return d + " " + MESES[m - 1] + (conAno ? " " + String(y).slice(2) : ""); };
export const diaSemana = (iso) => { const [y, m, d] = partes(iso); return DIAS[new Date(y, m - 1, d).getDay()]; };
export const longToday = () => { const t = todayISO(); return cap(diaSemana(t)) + " " + fDate(t); };
export const setTxt = (s) => (s.peso == null ? "Corporal" : fmt(s.peso)) + " × " + (s.reps == null ? "–" : s.reps);

/* ============================================================ ejercicios */
const CORPORALES = ["Dominadas", "Fondos"];
export const isBody = (ex) => CORPORALES.includes(ex);
// Un ejercicio con incremento null no lleva ciclos Bilbo (por ejemplo, dominadas sin lastre).
export const conCiclos = (ex) => { const e = S.DB.ejercicios.find((x) => x.nombre === ex); return !(e && e.incremento === null); };
export const nombresEjercicios = () => [...new Set([...S.DB.ejercicios.map((e) => e.nombre), ...CATALOGO])];
export function asegurarEjercicio(nombre) {
  if (!S.DB.ejercicios.some((e) => e.nombre === nombre)) S.DB.ejercicios.push({ nombre, incremento: nombre === "Dominadas" ? null : 2.5 });
}

export function e1(peso, reps, ex) {
  if (!reps) return null;
  let w = peso;
  if (isBody(ex)) { const pc = S.P.pc[S.P.atleta]; if (!pc) return null; w = pc + (peso || 0); }
  return w == null ? null : w * (1 + reps / 30);
}

/* ============================================================ historial y progresión */
export const sesionesDe = (atleta = S.P.atleta) => S.DB.sesiones.filter((s) => s.atleta === atleta);
export function history(ex, atleta = S.P.atleta, antesDe) {
  const out = [];
  for (const s of S.DB.sesiones) {
    if (s.atleta !== atleta || (antesDe && s.fecha >= antesDe)) continue;
    const ss = s.series.filter((x) => x.ejercicio === ex);
    if (ss.length) out.push({ fecha: s.fecha, series: ss });
  }
  return out.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
}
const previo = (ex) => history(ex, S.P.atleta, todayISO());
const kEj = (ex) => S.P.atleta + "|" + ex;
export const saltoManual = (ex) => (S.P.saltos || {})[kEj(ex)] || null;
export function ponerSalto(ex, manual) {
  S.P.saltos = { ...S.P.saltos };
  if (manual) S.P.saltos[kEj(ex)] = manual; else delete S.P.saltos[kEj(ex)];
  replanificar(ex); save();
}
const opciones = (ex) => ({ nombre: ex, manual: saltoManual(ex), sinCiclos: !conCiclos(ex) });
export const saltoDe = (ex) => aprender(history(ex), opciones(ex));
export const vecino = (ex, peso, dir) => pesoVecino(history(ex), peso || 0, dir, opciones(ex));
export const cycles = (ex) => ciclos(history(ex)).map((c) => ({
  ...c, n: c.sesiones.length,
  best: Math.max(0, ...c.sesiones.flatMap((s) => s.series.map((x) => e1(x.peso, x.reps, ex) || 0))),
}));
export const inicioPropuesto = (ex) => inicioCiclo(history(ex), opciones(ex));

export function propuesta(ex) {
  const h = previo(ex), ns = S.P.nextStart[kEj(ex)];
  if (ns && h.length && ns.after >= h[h.length - 1].fecha) return { peso: ns.peso, motivo: "elegido" };
  return proponer(h, opciones(ex));
}
// Última vez que hiciste esta serie (la 1.ª es la Bilbo, las demás las siguientes)
export function ultimaSerie(ex, si) {
  const h = previo(ex);
  for (let k = h.length - 1; k >= Math.max(0, h.length - 5); k--) {
    const x = h[k].series[si];
    if (x && x.reps != null && !(si === 0 && isBody(ex) && propuesta(ex).motivo === "corporal" && x.peso != null)) return { ...x, fecha: h[k].fecha };
  }
  return null;
}
// Repeticiones para superar la última vez, según el peso de hoy
export function objetivo(ex, si, peso) {
  const l = ultimaSerie(ex, si);
  if (!l) return null;
  if (l.peso === peso) return l.reps + 1;
  const meta = e1(l.peso, l.reps, ex);
  const w = isBody(ex) ? (S.P.pc[S.P.atleta] ? S.P.pc[S.P.atleta] + (peso || 0) : null) : peso;
  if (!meta || !w) return null;
  const n = Math.floor(30 * (meta / w - 1) + 1e-9) + 1;
  return n > 0 && n < 100 ? n : null;
}
// La última vez que hiciste la serie Bilbo con este mismo peso, en un ciclo anterior
export function mismaCarga(ex, peso) {
  if (peso == null) return null;
  const h = previo(ex), l = h.length && h[h.length - 1];
  for (let k = h.length - 2; k >= 0; k--) {
    const x = h[k].series[0];
    if (x.peso === peso && x.reps != null && h[k].fecha !== l.fecha) return { ...x, fecha: h[k].fecha };
  }
  return null;
}
export function porQue(ex, peso) {
  const p = propuesta(ex), l = ultimaSerie(ex, 0);
  if (p.motivo === "primera") return "Primera vez: pon el peso con el que harías unas 30 repeticiones";
  if (p.motivo === "corporal" || !l || l.peso == null || peso == null) return "";
  if (p.motivo === "ciclo" && peso === p.peso) return "Empieza ciclo nuevo";
  const d = peso - l.peso;
  if (Math.abs(d) < 0.001) return "Mismo peso que la última vez";
  return (d > 0 ? "+" : "−") + fmt(Math.abs(d)) + " kg";
}

/* ============================================================ plan de hoy */
const planKey = () => todayISO() + "|" + S.P.atleta;
const entrenos = () => sesionesDe().filter((s) => s.fecha < todayISO()).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
  .map((s) => ({ fecha: s.fecha, ejercicios: [...new Set(s.series.map((x) => x.ejercicio))] }));
export const misRutinas = () => rutinas(entrenos());

export function planItem(ex) {
  const h = previo(ex), ult = h.slice(-5).map((s) => s.series.length).reverse();
  // tantas series como sueles hacer; en empate, las del último día
  const n = ult.length ? ult.reduce((a, b) => (ult.filter((x) => x === b).length > ult.filter((x) => x === a).length ? b : a)) : 1;
  const sets = [];
  for (let i = 0; i < n; i++) {
    const l = i ? ultimaSerie(ex, i) : null;
    sets.push({ peso: i ? (l ? l.peso : null) : propuesta(ex).peso, reps: null, done: false });
  }
  if (!h.length && !isBody(ex)) sets[0].peso = 20;
  return { ej: ex, sets };
}
export function getPlan() {
  const P = S.P, k = planKey(), date = todayISO();
  const hay = P.plans[k];
  // un plan vacío guardado antes de que llegaran los datos de la nube se rehace
  if (hay && (hay.items.length || hay.blanco || !entrenos().length)) return hay;
  const hoy = S.DB.sesiones.find((s) => s.fecha === date && s.atleta === P.atleta);
  let items = [];
  if (hoy) {
    for (const st of hoy.series) {
      let it = items.find((i) => i.ej === st.ejercicio);
      if (!it) items.push(it = { ej: st.ejercicio, sets: [] });
      it.sets.push({ peso: st.peso, reps: st.reps, done: true });
    }
  } else {
    const r = rutinaDeHoy(entrenos());
    if (r) items = r.ejercicios.map(planItem);
  }
  for (const kk of Object.keys(P.plans)) if (!kk.startsWith(date)) delete P.plans[kk];
  P.plans[k] = { items, open: null };
  guardarLocal();
  return P.plans[k];
}
// Cambia los ejercicios de hoy sin tocar lo que ya está apuntado
export function usarRutina(ejercicios) {
  const p = getPlan(), hechos = p.items.filter((i) => i.sets.some((s) => s.done));
  p.items = [...hechos, ...ejercicios.filter((e) => !hechos.some((i) => i.ej === e)).map(planItem)];
  p.open = null; p.blanco = !ejercicios.length;
  save();
}
export function anadirEjercicio(ex) {
  asegurarEjercicio(ex);
  const p = getPlan();
  p.items.push(planItem(ex)); p.open = p.items.length - 1;
  save();
}
// Tras cambiar el salto o el ciclo, el peso pendiente de hoy se recalcula
function replanificar(ex) {
  const it = getPlan().items.find((i) => i.ej === ex);
  if (it && !it.sets.some((s) => s.done)) it.sets = planItem(ex).sets;
}
export function syncToday() {
  const plan = getPlan(), date = todayISO(), atleta = S.P.atleta;
  const series = [];
  for (const it of plan.items) for (const s of it.sets) if (s.done) series.push({ ejercicio: it.ej, peso: s.peso, reps: s.reps });
  ponerSesion(date, atleta, series);
}
export function ponerSesion(fecha, atleta, series) {
  const k = fecha + "|" + atleta;
  const antes = S.DB.sesiones.find((s) => clave(s) === k);
  Store.marcar(k, antes ? antes.series : null);
  S.DB.sesiones = S.DB.sesiones.filter((s) => clave(s) !== k);
  if (series.length) {
    S.DB.sesiones.push({ fecha, atleta, series });
    S.DB.sesiones.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  }
  save(); Store.subir();
}
export function borrarSesion(fecha) {
  delete S.P.plans[fecha + "|" + S.P.atleta];
  ponerSesion(fecha, S.P.atleta, []);
}
export function cicloTxt(it) {
  if (!conCiclos(it.ej) || isBody(it.ej)) return "";
  const cs = ciclos(previo(it.ej)); if (!cs.length) return "";
  const b = it.sets[0], l = cs[cs.length - 1];
  const nuevo = l.ultima.peso != null && b.peso != null && b.peso < l.ultima.peso;
  return nuevo ? `Ciclo ${cs.length + 1} · día 1` : `Ciclo ${cs.length} · día ${l.sesiones.length + 1}`;
}

/* ============================================================ por texto */
export const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
export const aliasHit = (n, q) => Object.keys(ALIAS).some((a) => ALIAS[a] === n && a.includes(q));
function resolveEx(name) {
  const n = norm(name).replace(/\(.*?\)/g, "").trim();
  if (ALIAS[n]) return ALIAS[n];
  const e = nombresEjercicios().find((x) => norm(x) === n);
  if (e) return e;
  for (const k of Object.keys(ALIAS).sort((a, b) => b.length - a.length)) if (n.startsWith(k)) return ALIAS[k];
  return null;
}
export function parseText(txt) {
  const out = [];
  for (let line of txt.split("\n")) {
    line = line.trim(); if (!line) continue;
    const m = line.match(/^([^:\d]+?)\s*:?\s*((?:b|bx|body|\d).*)$/i);
    if (!m) { out.push({ raw: line, err: "No encuentro series" }); continue; }
    const ex = resolveEx(m[1]);
    const sets = []; let bad = null;
    for (const p of m[2].split(/,(?!\d)|\s[-–]\s/)) {
      const t = p.trim(); if (!t) continue;
      const sm = t.replace(",", ".").match(/^(b|bx|body|\d+(?:[.,]\d+)?)\s*[×x*]\s*(\d+)\s*$/i) || t.match(/^(b|body)\s*(\d+)$/i);
      if (!sm) { bad = t; break; }
      sets.push({ peso: /^b/i.test(sm[1]) ? null : parseFloat(sm[1].replace(",", ".")), reps: parseInt(sm[2], 10) });
    }
    if (!ex) out.push({ raw: line, err: "No reconozco «" + m[1].trim() + "»" });
    else if (bad || !sets.length) out.push({ raw: line, ex, err: "No entiendo «" + (bad || m[2]) + "»" });
    else out.push({ raw: line, ex, sets });
  }
  return out;
}
export function anadirTexto(txt) {
  const p = getPlan();
  for (const r of parseText(txt).filter((x) => !x.err)) {
    asegurarEjercicio(r.ex);
    let it = p.items.find((i) => i.ej === r.ex);
    if (!it) p.items.push(it = { ej: r.ex, sets: [] });
    it.sets = it.sets.filter((s) => s.done);
    for (const s of r.sets) it.sets.push({ peso: s.peso, reps: s.reps, done: true });
  }
  syncToday();
}

/* ============================================================ progreso */
export function exercisesOf(atleta = S.P.atleta) {
  // primero los que más haces últimamente
  const limite = sesionesDe(atleta).slice(-20).map((s) => s.fecha)[0] || "", n = {};
  for (const s of sesionesDe(atleta)) for (const ex of new Set(s.series.map((x) => x.ejercicio))) n[ex] = (n[ex] || 0) + (s.fecha >= limite ? 100 : 1);
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
}
export function puntos(ex) {
  const body = isBody(ex) && !S.P.pc[S.P.atleta];
  return history(ex).map((s) => {
    let v = null, bs = null;
    for (const x of s.series) { const y = body ? (x.peso == null ? x.reps : null) : e1(x.peso, x.reps, ex); if (y && (v == null || y > v)) { v = y; bs = x; } }
    return { fecha: s.fecha, v, bs, series: s.series };
  }).filter((p) => p.v != null);
}
export function records(ex) {
  const body = isBody(ex) && !S.P.pc[S.P.atleta];
  return [["1 a 10 reps", 1, 10], ["11 a 15 reps", 11, 15], ["16 a 25 reps", 16, 25], ["Más de 25", 26, 999]].map(([l, a, b]) => {
    let best = null;
    for (const s of history(ex)) for (const x of s.series) if (x.reps >= a && x.reps <= b) {
      const v = body ? x.reps : e1(x.peso, x.reps, ex) || x.peso || 0;
      if (!best || v > best.v) best = { v, x, f: s.fecha };
    }
    return best && { l, ...best };
  }).filter(Boolean);
}

/* ============================================================ copia de seguridad */
export const textoCopia = () => JSON.stringify({ app: "bilbo", fecha: todayISO(), ...S.DB });
export function importar(txt) {
  const r = traerCopia(S.DB, JSON.parse(txt));
  const antes = new Map(S.DB.sesiones.map((s) => [clave(s), s.series]));
  for (const k of r.cambiadas) Store.marcar(k, antes.get(k) || null);
  S.DB = r.db;
  delete S.P.plans[planKey()];
  ajustarPersona(); save(); Store.subir();
  return r;
}

/* ============================================================ arranque */
// Si quien está elegido no tiene entrenos y otra persona sí, se elige la que más tiene.
export function ajustarPersona() {
  const n = {};
  for (const s of S.DB.sesiones) n[s.atleta] = (n[s.atleta] || 0) + 1;
  const con = Object.keys(n).sort((a, b) => n[b] - n[a]);
  if (con.length && !n[S.P.atleta] && S.P.atleta === "yo") {
    S.P.atleta = con[0];
    S.P.atletas = S.P.atletas.filter((a) => a !== "yo");
  }
  S.P.atletas = [...new Set([...S.P.atletas, S.P.atleta, ...con])];
}
// Lo que llega de la nube, ya juntado con lo que faltaba por subir.
export function recibir({ db, prefs }) {
  S.DB = db;
  if (prefs) S.P = { ...PREFS(), ...prefs };
  if (Array.isArray(S.P.pc)) S.P.pc = {};
  ajustarPersona(); cuadrarPlan(); guardarLocal(); cambiado();
}
// El plan de hoy tiene que decir lo mismo que el entreno guardado, aunque se haya apuntado en otro aparato.
function cuadrarPlan() {
  const plan = S.P.plans[planKey()];
  if (!plan) return;
  const hoy = S.DB.sesiones.find((s) => clave(s) === planKey()), hechas = new Map();
  for (const x of hoy ? hoy.series : []) { if (!hechas.has(x.ejercicio)) hechas.set(x.ejercicio, []); hechas.get(x.ejercicio).push({ peso: x.peso, reps: x.reps, done: true }); }
  for (const it of plan.items) {
    const h = hechas.get(it.ej) || [], antes = it.sets.filter((s) => s.done);
    hechas.delete(it.ej);
    if (JSON.stringify(h.map((s) => [s.peso, s.reps])) === JSON.stringify(antes.map((s) => [s.peso, s.reps]))) continue;
    it.sets = h.length ? [...h, ...it.sets.slice(h.length).filter((s) => !s.done)] : planItem(it.ej).sets;
  }
  for (const [ej, sets] of hechas) plan.items.push({ ej, sets });
}
Store.conectar({ leer: () => S, recibir });
// Al entrar con otra cuenta: lo que había se aparta en este móvil y se empieza con lo de la cuenta nueva.
export function vaciar() { S.DB = VACIO(); S.P = PREFS(); guardarLocal(); }
