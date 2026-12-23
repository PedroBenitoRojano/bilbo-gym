// Hoy: los ejercicios de tu entreno, con el peso y las repeticiones que tocan.
import {
  getPlan, save, cambiado, ultimaSerie, objetivo, mismaCarga, porQue,
  e1, fmt, fmt1, setTxt, longToday, fDate, cicloTxt, sesionesDe,
} from "./logica.js";
import { Cabecera, Icono } from "./comun.jsx";

const Peso = ({ p }) => (p == null ? <>Corporal</> : <>{fmt(p)} <small>kg</small></>);

export default function Hoy({ abrir, irA }) {
  const plan = getPlan();
  const total = plan.items.reduce((a, i) => a + i.sets.length, 0);
  const hechas = plan.items.reduce((a, i) => a + i.sets.filter((s) => s.done).length, 0);
  let abierta = plan.open;
  if (abierta == null || !plan.items[abierta]) abierta = plan.items.findIndex((i) => i.sets.some((s) => !s.done));
  const nuevo = !sesionesDe().length;
  const abrirTarjeta = (i) => { plan.open = i; save(); cambiado(); };

  return (
    <div className="b-columna">
      <Cabecera antetitulo={longToday()} titulo="Hoy" abrir={abrir} irA={irA} />
      {plan.items.length > 0 && (
        <div className="b-progreso">
          <div className="b-fila b-entre">
            <span className="b-suave">{hechas === total ? "Entreno terminado" : `${hechas} de ${total} series`}</span>
            {!nuevo && <button className="b-mini" onClick={() => abrir({ tipo: "rutina" })}>Cambiar entreno</button>}
          </div>
          <div className="b-barra"><i style={{ width: (total ? Math.round(hechas / total * 100) : 0) + "%" }} /></div>
        </div>
      )}
      <div className="b-lista">
        {!plan.items.length && (
          <div className="b-vacio">
            <p className="b-t b-t-grande">{nuevo ? "Tu primer entreno" : "Entreno en blanco"}</p>
            <p>{nuevo ? "Añade los ejercicios que haces hoy. La próxima vez ya salen puestos, con el peso que toca." : "Añade el primer ejercicio."}</p>
            <button className="b-btn" onClick={() => abrir({ tipo: "ejercicio" })}>Añadir ejercicio</button>
          </div>
        )}
        {plan.items.map((it, i) => (i === abierta
          ? <Abierta key={it.ej} it={it} i={i} plan={plan} abrir={abrir} />
          : <Cerrada key={it.ej} it={it} onClick={() => abrirTarjeta(i)} />))}
      </div>
      <div className="b-acciones">
        {plan.items.length > 0 && <button className="b-btn2" onClick={() => abrir({ tipo: "ejercicio" })}>Añadir ejercicio</button>}
        <button className="b-btn2" onClick={() => irA("texto")}>Apuntar por texto</button>
      </div>
    </div>
  );
}

function Cerrada({ it, onClick }) {
  const todas = it.sets.every((s) => s.done), alguna = it.sets.some((s) => s.done), s = it.sets[0];
  const meta = objetivo(it.ej, 0, s.peso);
  if (!todas) {
    return (
      <button className="b-tarjeta b-fila" onClick={onClick}>
        <span className="b-crece"><span className="b-t">{it.ej}</span>{alguna && <span className="b-sub">{it.sets.filter((x) => x.done).map(setTxt).join(" · ")}</span>}</span>
        {!alguna && <span className="b-toca"><Peso p={s.peso} />{meta && <> × {meta}</>}</span>}
        <span className="b-mu"><Icono n="derecha" t={16} /></span>
      </button>
    );
  }
  const l = ultimaSerie(it.ej, 0), v = e1(s.peso, s.reps, it.ej), va = l && e1(l.peso, l.reps, it.ej);
  return (
    <button className="b-tarjeta b-fila" onClick={onClick}>
      <span className="b-check"><Icono n="check" t={16} g={3} /></span>
      <span className="b-crece"><span className="b-t">{it.ej}</span><span className="b-sub">{it.sets.map(setTxt).join(" · ")}</span></span>
      {v && va ? <span className={v >= va ? "b-delta" : "b-delta b-baja"}>1RM {v >= va ? "+" : "−"}{fmt1(Math.abs(v - va))}</span> : null}
    </button>
  );
}

function Abierta({ it, i, plan, abrir }) {
  const siguiente = it.sets.findIndex((x) => !x.done), ciclo = cicloTxt(it);
  const cambiar = (f) => { f(); save(); cambiado(); };
  const ultima = it.sets[it.sets.length - 1];
  return (
    <div className="b-tarjeta b-abierta">
      <div className="b-fila b-entre">
        <h2 className="b-t b-t-grande">{it.ej}</h2>
        {ciclo && <span className="b-chip">{ciclo}</span>}
      </div>
      {it.sets.map((s, si) => <Serie key={si} it={it} s={s} si={si} sigue={si === siguiente} abrir={(modo) => abrir({ tipo: "serie", i, s: si, modo })} />)}
      <div className="b-fila b-mt b-hueco8 b-pie">
        <button className="b-mini" onClick={() => cambiar(() => it.sets.push({ peso: ultima.peso, reps: null, done: false }))}>Añadir serie</button>
        {it.sets.length > 1 && !ultima.done && <button className="b-mini" onClick={() => cambiar(() => it.sets.pop())}>Quitar serie</button>}
        {!it.sets.some((s) => s.done) && <button className="b-mini" onClick={() => cambiar(() => { plan.items.splice(i, 1); plan.open = null; plan.blanco = !plan.items.length; })}>Quitar ejercicio</button>}
      </div>
    </div>
  );
}

function Serie({ it, s, si, sigue, abrir }) {
  const l = ultimaSerie(it.ej, si), meta = objetivo(it.ej, si, s.peso), otra = si === 0 && !s.done ? mismaCarga(it.ej, s.peso) : null;
  const nota = si === 0 && !s.done ? porQue(it.ej, s.peso) : "";
  return (
    <div className="b-serie">
      <div className="b-crece">
        <div className="b-lab">{si === 0 ? "Serie Bilbo" : `Serie ${si + 1}`}</div>
        <div className="b-meta">
          <button className="b-peso" aria-label={`Cambiar el peso, ahora ${s.peso == null ? "corporal" : fmt(s.peso) + " kg"}`} onClick={() => abrir("peso")}><Peso p={s.peso} /></button>
          {s.done ? <span className="b-reps">× {s.reps ?? "–"}</span> : meta ? <span className="b-reps">× {meta} <small>o más</small></span> : null}
        </div>
        {(nota || l) && <div className="b-sub">{nota && <span className="b-fuerte">{nota}</span>}{nota && l && " · "}{l && <>{nota ? "la" : "La"} última: {setTxt(l)}</>}</div>}
        {otra && <div className="b-sub">Con este peso: {otra.reps} reps el {fDate(otra.fecha)}</div>}
      </div>
      <button className={"b-apuntar" + (s.done ? " b-hecho" : sigue ? " b-ac" : "")} onClick={() => abrir("reps")}>{s.done ? "Corregir" : "Apuntar"}</button>
    </div>
  );
}
