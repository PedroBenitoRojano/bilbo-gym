import test from "node:test";
import assert from "node:assert/strict";
import { fusionarSeries, mismasSeries, traerCopia, ultimaTanda } from "../src/fusion.js";

const s = (ejercicio, peso, reps) => ({ ejercicio, peso, reps });
const banca = s("Banca", 50, 20), banca2 = s("Banca", 70, 8), remo = s("Remo", 40, 15);

test("cada aparato apuntó un ejercicio distinto: quedan los dos", () => assert.ok(mismasSeries(fusionarSeries([], [banca], [remo]), [banca, remo])));
test("solo cambió el móvil", () => assert.ok(mismasSeries(fusionarSeries([banca], [banca, banca2], [banca]), [banca, banca2])));
test("solo cambió la nube", () => assert.ok(mismasSeries(fusionarSeries([banca], [banca], [banca, banca2]), [banca, banca2])));
test("lo borrado en el móvil no vuelve", () => assert.deepEqual(fusionarSeries([banca, remo], [banca], [banca, remo]), [banca]));
test("cambiaron los dos: la que tiene más series", () => assert.equal(fusionarSeries([banca], [s("Banca", 55, 9)], [banca, banca2]).length, 2));
test("traer una copia añade lo que falta y no borra nada", () => {
  const db = { ejercicios: [{ nombre: "Banca", incremento: 2.5 }], sesiones: [{ fecha: "2025-01-01", atleta: "yo", series: [banca] }, { fecha: "2025-01-05", atleta: "yo", series: [remo] }] };
  const r = traerCopia(db, { ejercicios: [], sesiones: [{ fecha: "2025-01-01", atleta: "yo", series: [banca, banca2] }, { fecha: "2025-01-09", atleta: "yo", series: [remo] }] });
  assert.deepEqual([r.nuevas, r.completadas, r.db.sesiones.length], [1, 1, 3]);
  assert.equal(r.db.sesiones[0].series.length, 2);
  assert.ok(r.db.ejercicios.some((e) => e.nombre === "Remo"));
  assert.equal(traerCopia(r.db, { sesiones: r.db.sesiones }).cambiadas.length, 0);
});
test("algo que no es una copia se rechaza", () => { for (const x of [null, {}, { sesiones: [{ fecha: "ayer", series: [] }] }]) assert.throws(() => traerCopia({ ejercicios: [], sesiones: [] }, x)); });
test("si un guardado se cortó a medias, vale la última tanda", () => {
  const filas = [{ id: 1, orden: 1 }, { id: 2, orden: 2 }, { id: 3, orden: 1 }, { id: 4, orden: 2 }, { id: 5, orden: 3 }];
  assert.deepEqual(ultimaTanda(filas).map((f) => f.id), [3, 4, 5]);
});
