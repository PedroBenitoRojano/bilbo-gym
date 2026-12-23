// Progreso: un ejercicio cada vez. 1RM estimado, gráfica, ciclos, cómo subes y récords.
import { useEffect, useRef, useState } from "react";
import { S, getPlan, exercisesOf, puntos, records, cycles, conCiclos, isBody, saltoDe, saltoManual, fmt, fmt1, fDate, setTxt, todayISO, MESES } from "./logica.js";
import { Cabecera, Desplegable } from "./comun.jsx";

const RANGOS = [["3m", "3 meses", 92], ["6m", "6 meses", 183], ["1a", "1 año", 366], ["todo", "Todo", 1e5]];
const dia = (iso) => Date.parse(iso + "T00:00:00Z") / 864e5;

export default function Progreso({ abrir, irA, prog, setProg }) {
  const exs = exercisesOf();
  const cab = <Cabecera titulo="Progreso" abrir={abrir} irA={irA} />;
  if (!exs.length) return <div className="b-columna">{cab}<div className="b-vacio">Cuando apuntes tu primer entreno, aquí verás cómo progresas.</div></div>;
  const ex = [prog.ex, ...getPlan().items.map((i) => i.ej), exs[0]].find((e) => exs.includes(e));
  const pts = puntos(ex), sinPeso = isBody(ex) && !S.P.pc[S.P.atleta];
  const ultimo = pts[pts.length - 1], mejor = pts.reduce((a, b) => (!a || b.v > a.v ? b : a), null);
  const u = sinPeso ? "reps" : "kg", val = (v) => (sinPeso ? v : fmt1(v));
  const desde = dia(todayISO()) - RANGOS.find(([k]) => k === prog.rango)[2];
  const marcas = records(ex);

  return (
    <div className="b-ancho">
      {cab}
      <div className="b-filtros b-uno">
        <Desplegable etiqueta="Ejercicio" valor={ex} onChange={(v) => setProg({ ...prog, ex: v })} opciones={exs.map((e) => [e, e])} />
      </div>
      <div className="b-rejilla">
        <section>
          {ultimo && (
            <div className="b-resumen">
              <div><div className="b-sub">{sinPeso ? "Repeticiones" : "1RM estimado"} · {fDate(ultimo.fecha)}</div><div className="b-cifra">{val(ultimo.v)} <small>{u}</small></div></div>
              <div className="b-der"><div className="b-sub">Mejor marca</div><div className="b-cifra-2">{val(mejor.v)} {u}</div><div className="b-sub">{setTxt(mejor.bs)} · {fDate(mejor.fecha, true)}</div></div>
            </div>
          )}
          {isBody(ex) && sinPeso && <div className="b-hueco"><button className="b-btn2" onClick={() => abrir({ tipo: "pesoCorporal" })}>Poner mi peso corporal para ver el 1RM</button></div>}
          <div className="b-segmentos" role="group" aria-label="Fechas">
            {RANGOS.map(([k, l]) => <button key={k} aria-pressed={prog.rango === k} className={prog.rango === k ? "b-on" : ""} onClick={() => setProg({ ...prog, rango: k })}>{l}</button>)}
          </div>
          <Grafica key={ex + prog.rango} pts={pts.filter((p) => dia(p.fecha) >= desde)} sinPeso={sinPeso} />
        </section>
        <section>
          {conCiclos(ex) && !isBody(ex) && <><ComoSubes ex={ex} abrir={abrir} /><Ciclos ex={ex} /></>}
          {marcas.length > 0 && (
            <div className="b-seccion">
              <h2>Récords</h2>
              <div className="b-dos">
                {marcas.map((t) => <div className="b-tile" key={t.l}><span className="b-sub">{t.l}</span><b>{setTxt(t.x)}</b><span className="b-sub">{fDate(t.f, true)}</span></div>)}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function textoSalto(ex) {
  const m = saltoManual(ex), a = saltoDe(ex);
  if (m && m.pesos) return ["Los pesos que hay", m.pesos.map(fmt).join(" · ")];
  if (m) return [`+${fmt(m.salto)} kg`, "Lo has puesto tú"];
  if (a.origen === "defecto") return [`+${fmt(a.salto)} kg`, "Por defecto, hasta que subas tres veces"];
  return a.repite ? [`+${fmt(a.salto)} kg`, "Aprendido: sueles repetir peso antes de subir"] : [`+${fmt(a.salto)} kg`, `Aprendido de tus últimas ${a.subidas} subidas`];
}
function ComoSubes({ ex, abrir }) {
  const [t, sub] = textoSalto(ex);
  return (
    <div className="b-seccion">
      <h2>Cuánto subes</h2>
      <div className="b-tarjeta b-fila">
        <span className="b-crece"><span className="b-t b-t-grande">{t}</span><span className="b-sub">{sub}</span></span>
        <button className="b-mini" onClick={() => abrir({ tipo: "salto", ex })}>Cambiar</button>
      </div>
    </div>
  );
}

function Ciclos({ ex }) {
  const [todos, setTodos] = useState(false);
  const cs = cycles(ex).map((c, i) => ({ ...c, i: i + 1 })).reverse(), max = Math.max(...cs.map((c) => c.best));
  const ver = todos ? cs : cs.slice(0, 5);
  return (
    <div className="b-seccion">
      <h2>Ciclos</h2>
      <div className="b-ciclos">
        {ver.map((c, k) => (
          <div key={c.i} className={k === 0 ? "b-ciclo b-actual" : "b-ciclo"}>
            <span className="b-num">{c.i}</span>
            <span className="b-crece"><span className="b-t">{fmt(c.desde) || "Corporal"}{c.ultima.peso !== c.desde && <> → {fmt(c.ultima.peso) || "corporal"}</>}{c.ultima.peso != null && " kg"}</span><span className="b-sub">{k === 0 ? "Ahora" : fDate(c.ini, true)} · {c.n} {c.n === 1 ? "entreno" : "entrenos"}</span></span>
            {c.best > 0 && <span className="b-der"><span className="b-sub">1RM</span><span className={c.best === max ? "b-ac-tx" : ""}>{fmt1(c.best)}</span></span>}
          </div>
        ))}
      </div>
      {cs.length > 5 && !todos && <button className="b-btn2 b-mt" onClick={() => setTodos(true)}>Ver los {cs.length} ciclos</button>}
    </div>
  );
}

const paso = (x) => { const p = 10 ** Math.floor(Math.log10(x)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

// Eje de fechas real: un mes sin entrenar se ve como un hueco, no como un salto.
function Grafica({ pts, sinPeso }) {
  const caja = useRef(null);
  const [W, setW] = useState(0), [sel, setSel] = useState(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(caja.current);
    return () => ro.disconnect();
  }, []);
  if (pts.length < 2) return <div className="b-panel"><div ref={caja} className="b-vacio">{pts.length ? "Con un entreno más empieza la gráfica" : "Sin entrenos en estas fechas"}</div></div>;

  const H = Math.round(Math.min(300, Math.max(200, W * 0.45))), X0 = 34, X1 = W - 10, Y0 = 12, Y1 = H - 26;
  const vs = pts.map((p) => p.v), min = Math.min(...vs), max = Math.max(...vs), st = paso(Math.max(max - min, 2) / 3);
  const lo = Math.max(0, Math.floor((min - st * 0.2) / st) * st), hi = Math.ceil((max + st * 0.2) / st) * st;
  const d0 = dia(pts[0].fecha), d1 = dia(pts[pts.length - 1].fecha);
  const x = (p) => X0 + (dia(p.fecha) - d0) / Math.max(1, d1 - d0) * (X1 - X0), y = (v) => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
  const ticks = []; for (let t = lo; t <= hi + 1e-6; t += st) ticks.push(t);
  const linea = pts.map((p, i) => (i ? "L" : "M") + x(p).toFixed(1) + " " + y(p.v).toFixed(1)).join("");
  // meses: tantos como quepan
  const meses = [];
  for (let d = new Date(d0 * 864e5), t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)); t / 864e5 <= d1; t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1))) meses.push(t);
  const cada = Math.max(1, Math.ceil(meses.length / Math.max(1, Math.floor((X1 - X0) / 58))));
  const i = sel ?? pts.length - 1, p = pts[i];
  const elegir = (e) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let m = 0; pts.forEach((q, k) => { if (Math.abs(x(q) - px) < Math.abs(x(pts[m]) - px)) m = k; });
    setSel(m);
  };
  const tecla = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setSel(Math.max(0, Math.min(pts.length - 1, i + d))); } };
  return (
    <div className="b-panel">
      <div className="b-lectura" aria-live="polite">
        <span className="b-t">{fDate(p.fecha, true)}</span>
        <span className="b-sub">{setTxt(p.bs)}{!sinPeso && <> · 1RM {fmt1(p.v)} kg</>}</span>
      </div>
      <div ref={caja} className="b-grafica">
        {W > 0 && (
          <svg width={W} height={H} role="img" tabIndex={0} onKeyDown={tecla} onPointerDown={elegir} onPointerMove={elegir}
            aria-label={`${sinPeso ? "Repeticiones" : "1RM estimado en kg"}: de ${fmt1(pts[0].v)} el ${fDate(pts[0].fecha, true)} a ${fmt1(pts[pts.length - 1].v)} el ${fDate(pts[pts.length - 1].fecha, true)}`}>
            {ticks.map((t) => <g key={t}><line x1={X0} x2={X1} y1={y(t)} y2={y(t)} className="b-g-rejilla" /><text x={X0 - 8} y={y(t) + 4} textAnchor="end" className="b-g-texto">{fmt(t)}</text></g>)}
            {meses.length ? meses.map((t, k) => (k % cada ? null : <text key={k} x={Math.min(X1 - 14, Math.max(X0 + 14, X0 + (t / 864e5 - d0) / (d1 - d0) * (X1 - X0)))} y={H - 6} textAnchor="middle" className="b-g-texto">{MESES[t.getUTCMonth()]}{(t.getUTCMonth() === 0 || k === 0) && " " + String(t.getUTCFullYear()).slice(2)}</text>))
              : <><text x={X0} y={H - 6} className="b-g-texto">{fDate(pts[0].fecha)}</text><text x={X1} y={H - 6} textAnchor="end" className="b-g-texto">{fDate(pts[pts.length - 1].fecha)}</text></>}
            <path d={linea} className="b-g-linea" />
            {sel != null && <line x1={x(p)} x2={x(p)} y1={Y0} y2={Y1} className="b-g-cruz" />}
            <circle cx={x(p)} cy={y(p.v)} r="5" className="b-g-punto" />
          </svg>
        )}
      </div>
    </div>
  );
}
