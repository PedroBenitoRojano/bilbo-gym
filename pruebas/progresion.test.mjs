// Casos con la forma de entrenos reales y los pesos cambiados.
import test from "node:test";
import assert from "node:assert/strict";
import { aprender, pesoVecino, proponer, ciclos, inicioCiclo, saltoPorDefecto } from "../src/progresion.js";

// h([peso, reps], …): un entreno cada tres días, solo con la serie Bilbo
const h = (...xs) => xs.map(([peso, reps], i) => ({ fecha: new Date(Date.UTC(2025, 0, 1 + i * 3)).toISOString().slice(0, 10), series: [{ peso, reps }] }));
const sube = (desde, salto, n, reps = 25) => h(...Array.from({ length: n }, (_, i) => [Math.round((desde + i * salto) * 100) / 100, reps]));

for (const salto of [1.25, 1.3, 2, 2.5, 5, 7.5]) {
  test(`aprende que subes de ${salto} en ${salto}`, () => {
    const hist = sube(30, salto, 6), a = aprender(hist, { nombre: "Press banca" });
    assert.equal(a.salto, salto);
    assert.equal(a.origen, "aprendido");
    assert.deepEqual(proponer(hist, { nombre: "Press banca" }), { peso: Math.round((30 + 6 * salto) * 100) / 100, motivo: "sube" });
  });
}
test("con menos de tres subidas usa un valor por defecto y lo dice", () => {
  const a = aprender(sube(40, 1.25, 3), { nombre: "Press banca" });
  assert.deepEqual([a.salto, a.origen], [2.5, "defecto"]);
  assert.equal(saltoPorDefecto("Press inclinado mancuernas"), 2);
  assert.equal(saltoPorDefecto("Sentadilla"), 5);
});
test("si cambias de discos, manda lo reciente", () => {
  assert.equal(aprender(h([40, 25], [45, 24], [50, 22], [55, 20], [56.25, 20], [57.5, 20], [58.75, 19], [60, 18])).salto, 1.25);
});
test("un salto raro de un día no cambia lo aprendido", () => {
  assert.equal(aprender(h([40, 30], [42.5, 28], [45, 27], [57.5, 15], [60, 15], [62.5, 15])).salto, 2.5);
});
test("en una máquina con placas desiguales propone la placa que existe", () => {
  const hist = h([31, 30], [38, 28], [44, 25], [51, 22], [56, 18], [31, 32], [38, 30], [44, 27]);
  assert.equal(proponer(hist, { nombre: "Remo gironda" }).peso, 51);
  assert.equal(pesoVecino(hist, 44, -1), 38);
});
test("con los pesos escritos a mano solo salen esos", () => {
  const manual = { pesos: [10, 12.5, 16, 18, 22.5] }, hist = sube(10, 2.5, 3);
  assert.equal(pesoVecino(hist, 12.5, 1, { manual }), 16);
  assert.equal(pesoVecino(hist, 16, -1, { manual }), 12.5);
  assert.equal(pesoVecino(hist, 22.5, 1, { manual }), 22.5);
  assert.equal(proponer(h([22.5, 30]), { manual }).motivo, "repite");
});
test("el salto puesto a mano manda sobre lo aprendido", () => {
  const manual = { salto: 1.3 }, hist = sube(40, 5, 6);
  assert.deepEqual([aprender(hist, { manual }).salto, aprender(hist, { manual }).origen], [1.3, "manual"]);
  assert.equal(proponer(hist, { manual }).peso, 66.3);
});
test("por debajo de 15 repeticiones se empieza otro ciclo con menos peso", () => {
  const hist = h([50, 30], [52.5, 28], [55, 25], [57.5, 22], [60, 18], [62.5, 13]), p = proponer(hist);
  assert.equal(p.motivo, "ciclo");
  assert.equal(p.peso, 55);
  assert.equal(inicioCiclo(hist), 55);
});
test("los ciclos se separan al bajar el peso", () => {
  const cs = ciclos(h([50, 30], [55, 20], [60, 13], [52.5, 28], [57.5, 22]));
  assert.deepEqual(cs.map((c) => [c.desde, c.sesiones.length, c.corte]), [[50, 3, 55], [52.5, 2, 57.5]]);
});
test("si sueles repetir el peso, propone repetir", () => {
  assert.equal(proponer(h([12, 15], [12, 16], [12, 18], [12, 19], [12, 20], [14, 15], [14, 16], [14, 17], [14, 18], [14, 19], [14, 20])).motivo, "repite");
});
test("primera vez, peso corporal y ejercicios sin ciclos", () => {
  assert.deepEqual(proponer([]), { peso: null, motivo: "primera" });
  assert.equal(proponer(h([null, 12], [null, 13], [null, 14])).motivo, "corporal");
  assert.deepEqual(proponer(h([20, 12]), { sinCiclos: true }), { peso: 20, motivo: "repite" });
});
test("una serie sin repeticiones apuntadas no rompe nada", () => {
  assert.equal(proponer(h([50, 25], [52.5, null])).peso, 55);
});
test("nunca propone menos de cero", () => assert.equal(pesoVecino(sube(1, 2.5, 2), 1, -1), 0));
