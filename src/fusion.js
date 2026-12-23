// Juntar entrenos sin perder ninguno: entre el móvil y la nube, y al traer una copia. Funciones puras.

export const clave = (s) => s.fecha + "|" + s.atleta;
const iguales = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
const porEjercicio = (series) => {
  const m = new Map();
  for (const x of series || []) { if (!m.has(x.ejercicio)) m.set(x.ejercicio, []); m.get(x.ejercicio).push({ ejercicio: x.ejercicio, peso: x.peso, reps: x.reps }); }
  return m;
};
export const mismasSeries = (a, b) => iguales([...porEjercicio(a).values()].flat(), [...porEjercicio(b).values()].flat());

// Tres versiones de un mismo día: base (la última que sabíamos de la nube; null si no existía,
// undefined si no se sabe), la del móvil y la de la nube. Gana quien haya cambiado cada ejercicio.
export function fusionarSeries(base, movil, nube) {
  if (!nube || !nube.length) return movil || [];
  const B = porEjercicio(base), M = porEjercicio(movil), N = porEjercicio(nube), out = [];
  for (const ej of new Set([...M.keys(), ...N.keys()])) {
    const b = B.get(ej), m = M.get(ej), n = N.get(ej);
    if (iguales(m, n)) out.push(...m);
    else if (base === undefined) out.push(...(!n || (m && m.length > n.length) ? m : n));
    else if (iguales(m, b)) out.push(...(n || []));   // solo cambió la nube
    else if (iguales(n, b)) out.push(...(m || []));   // solo cambió el móvil
    else out.push(...(!m || (n && n.length > m.length) ? n : m)); // cambiaron las dos: la que tenga más series
  }
  return out;
}

// Al guardar un día se escriben las series nuevas y luego se borran las viejas. Si se cortó la conexión
// en medio, en la nube quedan las dos tandas: cada una empieza en orden 1 y vale la última.
export function ultimaTanda(filas) {
  let tanda = [];
  for (const f of [...filas].sort((a, b) => a.id - b.id)) { if (f.orden === 1) tanda = []; tanda.push(f); }
  return tanda;
}

// Trae una copia sin borrar nada de lo que hay.
export function traerCopia(db, copia) {
  if (!copia || !Array.isArray(copia.sesiones)) throw new Error("copia no válida");
  const ses = new Map(db.sesiones.map((s) => [clave(s), s]));
  const cambiadas = [];
  let nuevas = 0, completadas = 0;
  for (const s of copia.sesiones) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.fecha) || !Array.isArray(s.series)) throw new Error("copia no válida");
    const limpia = { fecha: s.fecha, atleta: String(s.atleta || "yo"), series: s.series.filter((x) => x && x.ejercicio)
      .map((x) => ({ ejercicio: String(x.ejercicio), peso: x.peso == null ? null : Number(x.peso), reps: x.reps == null ? null : Number(x.reps) })) };
    if (!limpia.series.length) continue;
    const k = clave(limpia), hay = ses.get(k);
    if (!hay) { ses.set(k, limpia); cambiadas.push(k); nuevas++; continue; }
    const series = fusionarSeries(undefined, limpia.series, hay.series);
    if (!mismasSeries(series, hay.series)) { ses.set(k, { ...hay, series }); cambiadas.push(k); completadas++; }
  }
  const nombres = new Set(db.ejercicios.map((e) => e.nombre));
  const ejercicios = [...db.ejercicios];
  const extra = [...(copia.ejercicios || []), ...[...ses.values()].flatMap((s) => s.series.map((x) => ({ nombre: x.ejercicio, incremento: 2.5 })))];
  for (const e of extra) if (e && e.nombre && !nombres.has(e.nombre)) { nombres.add(e.nombre); ejercicios.push({ nombre: e.nombre, incremento: e.incremento === undefined ? 2.5 : e.incremento }); }
  return { db: { ejercicios, sesiones: [...ses.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)) }, nuevas, completadas, cambiadas };
}
