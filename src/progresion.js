// Progresión: mira lo que has subido de verdad en cada ejercicio y propone el siguiente peso.
// Funciones puras: entra un historial [{ fecha, series: [{ peso, reps }] }] de más viejo a más nuevo.

export const REPS_CORTE = 15;      // por debajo de 15 repeticiones se cierra el ciclo Bilbo
export const MIN_SUBIDAS = 3;      // con menos subidas que estas todavía no se aprende
const VENTANA_SUBIDAS = 8;         // subidas recientes que cuentan
const VENTANA_PESOS = 10;          // entrenos recientes de los que salen los pesos que existen
const OLVIDO = 0.75;               // cada subida más antigua pesa un poco menos
const CAIDA = 0.85;                // bajar más de un 15 % es empezar otro ciclo, no un ajuste

const red = (n) => Math.round(n * 100) / 100;
const mediana = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const bilbo = (sesion) => sesion.series[0];

// Punto de partida razonable mientras no hay datos tuyos. La app lo enseña como «por defecto».
export function saltoPorDefecto(nombre = "") {
  const n = nombre.toLowerCase();
  if (/mancuerna|martillo/.test(n)) return 2;
  if (/sentadilla|peso muerto|prensa|hip thrust|jal[oó]n|remo|m[aá]quina/.test(n)) return 5;
  return 2.5;
}

// Ciclos a partir de la serie Bilbo (la primera de cada entreno).
export function ciclos(hist) {
  const cs = [];
  let cur = null, prev = null;
  for (const s of hist) {
    const b = bilbo(s);
    if (cur && prev && b.peso != null && prev.peso != null && b.peso < prev.peso
      && (b.peso < prev.peso * CAIDA || (prev.reps != null && prev.reps < REPS_CORTE))) cur = null;
    if (!cur) { cur = { ini: s.fecha, desde: b.peso, sesiones: [], ultima: null, corte: null }; cs.push(cur); }
    cur.sesiones.push(s); cur.ultima = b;
    if (b.reps != null && b.reps >= REPS_CORTE) cur.corte = b.peso;
    if (b.peso != null) prev = b;
  }
  return cs;
}

// Qué salto haces en este ejercicio y si sueles subir o repetir.
export function aprender(hist, { nombre = "", manual = null } = {}) {
  const subidas = [], cambios = [];
  for (let i = 1; i < hist.length; i++) {
    const a = bilbo(hist[i - 1]).peso, b = bilbo(hist[i]).peso;
    if (a == null || b == null || b < a * CAIDA) continue;
    cambios.push(b > a);
    if (b > a) subidas.push(b - a);
  }
  const rec = subidas.slice(-VENTANA_SUBIDAS);
  let salto = saltoPorDefecto(nombre), aprendido = false;
  if (rec.length >= MIN_SUBIDAS) {
    // fuera los saltos raros (cambio de máquina, un día suelto con mucho más peso)
    const tope = 2.5 * mediana(rec), grupos = [];
    rec.filter((u) => u <= tope).reverse().forEach((u, i) => {
      const g = grupos.find((x) => Math.abs(x.salto - u) <= 0.12 * Math.max(x.salto, u));
      if (g) g.voto += OLVIDO ** i; else grupos.push({ salto: u, voto: OLVIDO ** i });
    });
    salto = red(grupos.sort((a, b) => b.voto - a.voto)[0].salto);
    aprendido = true;
  }
  const ult = cambios.slice(-6);
  const repite = cambios.length >= 4 && ult.filter(Boolean).length / ult.length < 1 / 3;
  if (manual && manual.salto > 0) return { salto: manual.salto, origen: "manual", subidas: rec.length, repite: false };
  return { salto, origen: aprendido ? "aprendido" : "defecto", subidas: rec.length, repite };
}

function pesosVistos(hist) {
  const v = new Set();
  for (const s of hist.slice(-VENTANA_PESOS)) for (const x of s.series) if (x.peso != null) v.add(x.peso);
  return [...v].sort((a, b) => a - b);
}

// El peso de al lado: hacia arriba (dir = 1) o hacia abajo (dir = -1).
// Si has escrito los pesos que hay, sale de esa lista. Si no, el salto habitual ajustado a un peso que ya has usado.
export function pesoVecino(hist, peso, dir, opciones = {}) {
  const lista = opciones.manual && opciones.manual.pesos;
  const { salto } = aprender(hist, opciones);
  const objetivo = red((peso || 0) + dir * salto);
  if (lista && lista.length) {
    const lado = lista.filter((p) => (dir > 0 ? p > peso + 0.001 : p < peso - 0.001));
    if (!lado.length) return peso;
    return opciones.manual.salto > 0
      ? lado.reduce((a, b) => (Math.abs(b - objetivo) < Math.abs(a - objetivo) ? b : a))
      : (dir > 0 ? Math.min(...lado) : Math.max(...lado));
  }
  if (opciones.manual && opciones.manual.salto > 0) return Math.max(0, objetivo);
  const cerca = pesosVistos(hist).filter((p) => (dir > 0 ? p > peso : p < peso) && Math.abs(p - objetivo) <= 0.35 * salto);
  if (cerca.length) return cerca.reduce((a, b) => (Math.abs(b - objetivo) < Math.abs(a - objetivo) ? b : a));
  return Math.max(0, objetivo);
}

// Dónde empieza el ciclo siguiente: donde empezó este más lo que sueles subir entre ciclos.
export function inicioCiclo(hist, opciones = {}) {
  const cs = ciclos(hist), c = cs[cs.length - 1];
  if (!c || c.desde == null) return null;
  const { salto } = aprender(hist, opciones);
  const ini = cs.map((x) => x.desde).filter((x) => x != null);
  const dif = ini.slice(1).map((x, i) => x - ini[i]).slice(-4);
  const extra = dif.length >= 2 ? Math.min(2 * salto, Math.max(0, mediana(dif))) : 2 * salto;
  let peso = c.desde;
  while (peso + 0.001 < c.desde + extra) {
    const sig = pesoVecino(hist, peso, 1, opciones);
    if (sig <= peso || sig > c.desde + extra + salto / 2) break;
    peso = sig;
  }
  return peso;
}

// Propuesta para hoy. motivo: primera · sube · repite · ciclo · corporal
export function proponer(hist, opciones = {}) {
  if (!hist.length) return { peso: null, motivo: "primera" };
  const ult5 = hist.slice(-5).map(bilbo);
  if (ult5.filter((b) => b.peso == null).length * 2 > ult5.length) return { peso: null, motivo: "corporal" };
  const conPeso = [...hist].reverse().find((s) => bilbo(s).peso != null);
  const b = bilbo(conPeso);
  if (opciones.sinCiclos) return { peso: b.peso, motivo: "repite" };
  if (b.reps != null && b.reps < REPS_CORTE) {
    const c = ciclos(hist).pop();
    const ini = inicioCiclo(hist, opciones);
    // un ciclo que ya empezó por debajo de 15 no es una serie Bilbo: se repite el peso
    if (c.sesiones.length > 1 && ini != null && ini < b.peso) return { peso: ini, motivo: "ciclo" };
    return { peso: b.peso, motivo: "repite" };
  }
  if (aprender(hist, opciones).repite) return { peso: b.peso, motivo: "repite" };
  const sig = pesoVecino(hist, b.peso, 1, opciones);
  return { peso: sig, motivo: sig > b.peso ? "sube" : "repite" };
}
