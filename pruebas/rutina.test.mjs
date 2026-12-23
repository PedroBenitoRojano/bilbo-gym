import test from "node:test";
import assert from "node:assert/strict";
import { rutinas, rutinaDeHoy } from "../src/rutina.js";

const dias = (...xs) => xs.map((ejercicios, i) => ({ fecha: `2025-03-${String(i + 1).padStart(2, "0")}`, ejercicios }));
const A = ["Banca", "Dominadas", "Inclinado"], B = ["Sentadilla", "Peso muerto", "Gemelos"];

test("si siempre haces lo mismo, sale lo mismo y en tu orden", () => assert.deepEqual(rutinaDeHoy(dias(A, A, A)).ejercicios, A));
test("lo que hiciste solo un día no se queda", () => assert.deepEqual(rutinaDeHoy(dias(A, A, A, ["Sentadilla", ...A])).ejercicios, A));
test("lo que casi siempre haces vuelve aunque ayer faltara", () => assert.deepEqual(rutinaDeHoy(dias(A, A, A, ["Banca", "Dominadas"])).ejercicios, A));
test("si alternas dos entrenos, toca el que hace más que no haces", () => {
  assert.deepEqual(rutinaDeHoy(dias(A, B, A, B, A)).ejercicios, B);
  assert.deepEqual(rutinaDeHoy(dias(A, B, A, B, A, B)).ejercicios, A);
  assert.equal(rutinas(dias(A, B, A, B)).length, 2);
});
test("con un solo entreno sale ese, y sin ninguno nada", () => {
  assert.deepEqual(rutinaDeHoy(dias(A)).ejercicios, A);
  assert.equal(rutinaDeHoy([]), null);
});
