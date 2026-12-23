// Historial: lo que hiciste cada día, sin tener que abrirlo, con filtro por ejercicio y por fechas.
import { useState } from "react";
import { sesionesDe, exercisesOf, cycles, diaSemana, setTxt, fmt1, e1, MESES_LARGOS, aISO } from "./logica.js";
import { Cabecera, Desplegable, Icono } from "./comun.jsx";

const haceMeses = (n) => { const d = new Date(); d.setMonth(d.getMonth() - n); return aISO(d); };

export default function Historial({ abrir, irA, filtro, setFiltro }) {
  const [n, setN] = useState(30);
  const todas = sesionesDe().sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const exs = exercisesOf(), ex = exs.includes(filtro.ex) ? filtro.ex : "";
  const anos = [...new Set(todas.map((s) => s.fecha.slice(0, 4)))];
  const periodo = filtro.periodo;
  const cambiar = (x) => { setFiltro({ ...filtro, ...x }); setN(30); };
  const dentro = (f) => !periodo || (periodo[0] === "m" ? f >= haceMeses(Number(periodo.slice(1))) : f.startsWith(periodo));
  const lista = todas.filter((s) => dentro(s.fecha) && (!ex || s.series.some((x) => x.ejercicio === ex)));

  const meses = [];
  for (const s of lista.slice(0, n)) {
    const k = s.fecha.slice(0, 7);
    if (!meses.length || meses[meses.length - 1].k !== k) meses.push({ k, ses: [], total: lista.filter((x) => x.fecha.startsWith(k)).length });
    meses[meses.length - 1].ses.push(s);
  }
  const cicloDe = new Map();
  if (ex) cycles(ex).forEach((c, i) => c.sesiones.forEach((s) => cicloDe.set(s.fecha, i + 1)));

  return (
    <div className="b-columna">
      <Cabecera titulo="Historial" abrir={abrir} irA={irA} />
      {!todas.length ? <div className="b-vacio">Aquí saldrán tus entrenos según los apuntes.</div> : (
        <>
          <div className="b-filtros">
            <Desplegable etiqueta="Ejercicio" valor={ex} onChange={(v) => cambiar({ ex: v })} opciones={[["", "Todos los ejercicios"], ...exs.map((e) => [e, e])]} />
            <Desplegable etiqueta="Fechas" valor={periodo} onChange={(v) => cambiar({ periodo: v })}
              opciones={[["", "Siempre"], ["m1", "Último mes"], ["m3", "Últimos 3 meses"], ...anos.map((a) => [a, a])]} />
          </div>
          <div className="b-cuenta">
            <span className="b-sub">{lista.length} {lista.length === 1 ? "entreno" : "entrenos"}</span>
            {(ex || periodo) && <button className="b-mini" onClick={() => cambiar({ ex: "", periodo: "" })}>Quitar filtros</button>}
          </div>
          {!lista.length && <div className="b-vacio">No hay entrenos con ese filtro.</div>}
          {meses.map((m) => (
            <section key={m.k} className="b-mes">
              <h2><span>{MESES_LARGOS[Number(m.k.slice(5)) - 1]} {m.k.slice(0, 4)}</span><span>{m.total}</span></h2>
              <div className="b-dias">
                {m.ses.map((s) => <Dia key={s.fecha} s={s} ex={ex} ciclo={cicloDe.get(s.fecha)} onClick={() => abrir({ tipo: "dia", fecha: s.fecha })} />)}
              </div>
            </section>
          ))}
          {lista.length > n && <div className="b-acciones"><button className="b-btn2" onClick={() => setN(n + 60)}>Ver más</button></div>}
        </>
      )}
    </div>
  );
}

function Dia({ s, ex, ciclo, onClick }) {
  const exs = [...new Set(s.series.map((x) => x.ejercicio))].filter((e) => !ex || e === ex);
  const mejor = ex ? Math.max(0, ...s.series.filter((x) => x.ejercicio === ex).map((x) => e1(x.peso, x.reps, ex) || 0)) : 0;
  return (
    <button className="b-dia" onClick={onClick}>
      <span className="b-dia-f"><b>{Number(s.fecha.slice(8))}</b><span>{diaSemana(s.fecha).slice(0, 3)}</span></span>
      <span className="b-crece">
        {exs.map((e) => (
          <span className="b-dia-e" key={e}>
            {!ex && <span>{e}</span>}
            <span className={ex ? "b-dia-s b-t" : "b-dia-s"}>{s.series.filter((x) => x.ejercicio === e).map(setTxt).join(" · ")}</span>
          </span>
        ))}
        {ex && (ciclo || mejor > 0) && <span className="b-sub">{[ciclo && cycles(ex).length > 1 && "Ciclo " + ciclo, mejor > 0 && "1RM " + fmt1(mejor) + " kg"].filter(Boolean).join(" · ")}</span>}
      </span>
      <span className="b-mu"><Icono n="derecha" t={16} /></span>
    </button>
  );
}
