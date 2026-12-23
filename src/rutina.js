// Qué entreno toca hoy, a partir de lo que vienes haciendo. Funciones puras.
// Entra una lista de entrenos [{ fecha, ejercicios: [nombre…] }] de más viejo a más nuevo.

const parecido = (a, b) => {
  const A = new Set(a), B = new Set(b);
  const comun = [...A].filter((x) => B.has(x)).length;
  return comun / (A.size + B.size - comun || 1);
};

// Tu último entreno sin lo que hiciste solo ese día, más lo que casi siempre haces y ese día faltó.
function nucleo(entrenos) {
  const ultimos = entrenos.slice(-4), veces = {};
  for (const e of ultimos) for (const x of e.ejercicios) veces[x] = (veces[x] || 0) + 1;
  const ultimo = entrenos[entrenos.length - 1].ejercicios;
  const r = ultimos.length > 1 ? ultimo.filter((x) => veces[x] >= 2) : [...ultimo];
  for (const x of Object.keys(veces)) if (veces[x] >= 3 && !r.includes(x)) r.push(x);
  return r.length ? r : [...ultimo];
}

// Agrupa los últimos entrenos que se parecen: si alternas A y B, salen dos rutinas.
export function rutinas(entrenos, ventana = 12) {
  const grupos = [];
  for (const e of entrenos.slice(-ventana).reverse()) {
    if (!e.ejercicios.length) continue;
    const g = grupos.find((x) => x.entrenos.some((y) => parecido(y.ejercicios, e.ejercicios) >= 0.5));
    if (g) g.entrenos.unshift(e); else grupos.push({ entrenos: [e] });
  }
  return grupos.map((g) => ({
    veces: g.entrenos.length,
    ultima: g.entrenos[g.entrenos.length - 1].fecha,
    ejercicios: nucleo(g.entrenos),
  })).filter((g) => g.ejercicios.length);
}

// La de hoy: la única que repites o, si alternas varias, la que hace más que no haces.
export function rutinaDeHoy(entrenos) {
  const rs = rutinas(entrenos, 6);
  if (!rs.length) return null;
  const fijas = rs.filter((r) => r.veces >= 2);
  if (!fijas.length) return rs[0];
  const max = Math.max(...fijas.map((r) => r.veces));
  const activas = fijas.filter((r) => r.veces * 2 >= max);
  if (activas.length > 1) return activas.sort((a, b) => (a.ultima < b.ultima ? -1 : 1))[0];
  return { ...activas[0], ejercicios: nucleo(entrenos) };
}
