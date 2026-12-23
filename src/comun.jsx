// Piezas compartidas por las pantallas.
import { useEffect, useReducer } from "react";
import { suscribir, S, cap } from "./logica.js";
import { Store } from "./store.js";

// Vuelve a pintar cuando cambian los datos o el estado de la nube.
export function useBilbo() {
  const [, tick] = useReducer((n) => n + 1, 0);
  useEffect(() => { const a = suscribir(tick), b = Store.suscribir(tick); return () => { a(); b(); }; }, []);
  return S;
}

const TRAZOS = {
  lapiz: "M4 20h4L19 9l-4-4L4 16v4z",
  check: "M5 12l5 5L20 7",
  abajo: "M6 9l6 6 6-6",
  derecha: "M9 6l6 6-6 6",
  volver: "M15 6l-6 6 6 6",
  mas: "M12 5v14M5 12h14",
  ajustes: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
  hoy: "M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12",
  progreso: "M3 17l6-6 4 4 8-8",
  historial: "M4 6h16M4 12h16M4 18h16",
};
export const Icono = ({ n, t = 20, g = 2 }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRAZOS[n]} /></svg>
);

export function Cabecera({ antetitulo, titulo, abrir, irA }) {
  return (
    <header className="b-cabecera">
      <div>
        {antetitulo && <div className="b-sub">{antetitulo}</div>}
        <h1 className="b-h1">{titulo}</h1>
      </div>
      <div className="b-cabecera-der">
        {S.P.atletas.length > 1 && (
          <button className="b-pill" onClick={() => abrir({ tipo: "atleta" })}>{cap(S.P.atleta)} <Icono n="abajo" t={14} g={2.5} /></button>
        )}
        <button className="b-redondo" onClick={() => irA("ajustes")} aria-label="Ajustes"><Icono n="ajustes" /></button>
      </div>
    </header>
  );
}

export function Volver({ titulo, onClick }) {
  return (
    <header className="b-cabecera b-cabecera-volver">
      <button className="b-volver" onClick={onClick} aria-label="Volver"><Icono n="volver" t={22} g={2.2} /></button>
      <h1 className="b-h1 b-h1-chico">{titulo}</h1>
    </header>
  );
}

export function Desplegable({ etiqueta, valor, onChange, opciones }) {
  return (
    <label className="b-desplegable">
      <span className="b-oculto">{etiqueta}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
      <Icono n="abajo" t={14} g={2.5} />
    </label>
  );
}
