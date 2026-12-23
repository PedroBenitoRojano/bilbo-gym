// Hojas que suben desde abajo en el móvil y salen centradas en el ordenador.
import { useEffect, useRef, useState } from "react";
import {
  S, REPS_CORTE, getPlan, save, cambiado, syncToday, ultimaSerie, mismaCarga, vecino, e1, fmt, fmt1, setTxt, cap, todayISO, fDate, diaSemana,
  isBody, conCiclos, cycles, inicioPropuesto, saltoDe, saltoManual, ponerSalto, exercisesOf, nombresEjercicios, anadirEjercicio, norm, aliasHit,
  misRutinas, usarRutina, borrarSesion, sesionesDe, importar,
} from "./logica.js";
import { Store, revisarNube } from "./store.js";
import { Icono } from "./comun.jsx";
import { FormularioEntrar } from "./Entrar.jsx";
import SQL from "../supabase/bilbo.sql?raw";
import { textoSalto } from "./Progreso.jsx";

const aNumero = (t) => { const n = parseFloat(String(t).replace(",", ".")); return Number.isFinite(n) ? n : null; };

export default function Hoja({ hoja, cerrar, abrir, aviso }) {
  const caja = useRef(null);
  useEffect(() => {
    const antes = document.activeElement;
    if (!caja.current.contains(antes)) caja.current.focus();
    const esc = (e) => { if (e.key === "Escape") cerrar(); };
    addEventListener("keydown", esc);
    return () => { removeEventListener("keydown", esc); antes?.focus?.(); };
  }, [cerrar]);
  const Cuerpo = { serie: Serie, finCiclo: FinCiclo, atleta: Atleta, ejercicio: Ejercicio, pesoCorporal: PesoCorporal, dia: Dia, rutina: Rutina,
    saltos: Saltos, salto: Salto, nube: Nube, entrar: Entrar, desconectar: Desconectar, pegarCopia: PegarCopia }[hoja.tipo];
  return (
    <div className="b-velo" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="b-hoja" role="dialog" aria-modal="true" tabIndex={-1} ref={caja}>
        <div className="b-asa" />
        <Cuerpo hoja={hoja} cerrar={cerrar} abrir={abrir} aviso={aviso} />
      </div>
    </div>
  );
}
const Titulo = ({ children }) => <h2 className="b-t b-t-grande">{children}</h2>;

/* ---------- apuntar una serie */
function Serie({ hoja, cerrar, abrir, aviso }) {
  const plan = getPlan(), it = plan.items[hoja.i], set = it.sets[hoja.s], ex = it.ej;
  const [e, setE] = useState({ peso: set.peso, reps: set.done && set.reps != null ? String(set.reps) : "", modo: hoja.modo, txt: null, virgen: true });
  const enPeso = e.modo === "peso";
  const bajar = vecino(ex, e.peso, -1), subir = vecino(ex, e.peso, 1);
  const siguientes = [subir]; while (siguientes.length < 3) { const x = vecino(ex, siguientes[siguientes.length - 1], 1); if (x <= siguientes[siguientes.length - 1]) break; siguientes.push(x); }
  const l = ultimaSerie(ex, hoja.s), r = parseInt(e.reps || "0", 10), v = r > 0 ? e1(e.peso, r, ex) : null, va = l && e1(l.peso, l.reps, ex);
  const otra = hoja.s === 0 ? mismaCarga(ex, e.peso) : null;
  const cierra = hoja.s === 0 && r > 0 && r < REPS_CORTE && conCiclos(ex) && e.peso != null;

  // El peso escrito a mano pasa a número al salir de él
  const fijar = (x) => (x.txt == null ? x : { ...x, peso: aNumero(x.txt) ?? x.peso, txt: null });
  const modo = (m) => setE((x) => (m === "peso" ? { ...x, modo: "peso", txt: "" } : { ...fijar(x), modo: "reps" }));
  const poner = (p) => setE((x) => ({ ...x, peso: p, txt: null }));
  const tecla = (k) => setE((x0) => {
    const x = { ...x0 };
    if (x.modo === "peso") {
      let t = x.txt ?? "";
      if (k === "⌫") t = t.slice(0, -1);
      else if (k === ",") { if (!t.includes(",")) t = (t || "0") + ","; }
      else { const [ent, dec] = t.split(","); if (dec == null ? ent.length < 3 : dec.length < 2) t = (t === "0" ? "" : t) + k; }
      return { ...x, txt: t, peso: aNumero(t) ?? x.peso };
    }
    // al corregir una serie ya hecha, el primer número sustituye al que había
    if (x.virgen && k !== "⌫") x.reps = "";
    x.virgen = false;
    if (k === "⌫") x.reps = x.reps.slice(0, -1);
    else if (x.reps.length < 3) x.reps = (x.reps === "0" ? "" : x.reps) + k;
    return x;
  });
  useEffect(() => {
    const f = (ev) => {
      if (/^\d$/.test(ev.key)) tecla(ev.key);
      else if (ev.key === "Backspace") tecla("⌫");
      else if (ev.key === "," || ev.key === ".") { if (enPeso) tecla(","); }
      else if (ev.key === "Enter" && ev.target.tagName !== "BUTTON") guardar();
      else return;
      ev.preventDefault();
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });

  const guardar = () => {
    const x = fijar(e); plan.open = hoja.i;
    if (x.reps === "" || x.reps === "0") {
      set.peso = x.peso; if (set.done) syncToday(); else save();
      cerrar(); cambiado(); return;
    }
    const n = parseInt(x.reps, 10);
    set.peso = x.peso; set.reps = n; set.done = true;
    if (it.sets.every((y) => y.done)) plan.open = null;
    syncToday(); cambiado();
    const ini = inicioPropuesto(ex), cs = cycles(ex), c = cs[cs.length - 1];
    if (hoja.s === 0 && n < REPS_CORTE && conCiclos(ex) && x.peso != null && ini != null && ini < x.peso && c.n > 1) abrir({ tipo: "finCiclo", ex });
    else { cerrar(); aviso("Serie guardada"); }
  };
  const borrar = () => { set.done = false; set.reps = null; plan.open = hoja.i; syncToday(); cerrar(); cambiado(); };
  const kg = (x) => (x == null ? "" : fmt(x));

  return (
    <>
      <div className="b-fila b-entre"><Titulo>{ex}</Titulo><span className="b-sub">{hoja.s === 0 ? "Serie Bilbo" : `Serie ${hoja.s + 1}`}</span></div>
      <div className={enPeso ? "b-stepper b-activo" : "b-stepper"}>
        <button onClick={() => poner(bajar)} disabled={!e.peso} aria-label={`Bajar a ${fmt(bajar)} kg`}>−{kg((e.peso || 0) - bajar)}</button>
        <button className="b-wval" onClick={() => modo("peso")} aria-label="Escribir el peso">{e.txt != null ? (e.txt || "–") : e.peso == null ? "Corporal" : fmt(e.peso)}{(e.txt != null || e.peso != null) && <small>kg</small>}</button>
        <button onClick={() => poner(subir)} aria-label={`Subir a ${fmt(subir)} kg`}>+{kg(subir - (e.peso || 0))}</button>
      </div>
      <div className="b-chips">
        {siguientes.map((p) => <button key={p} onClick={() => poner(p)}>{fmt(p)} kg</button>)}
        {(isBody(ex) || e.peso == null) && <button className={e.peso == null ? "b-on" : ""} onClick={() => poner(null)}>Corporal</button>}
      </div>
      <button className={enPeso ? "b-campo-reps" : "b-campo-reps b-activo"} onClick={() => modo("reps")}>
        <span className="b-reps-grande">{e.reps || "–"}</span><span className="b-sub">repeticiones</span>
      </button>
      <div className="b-centro b-notas">
        <div className={v && va && v >= va ? "b-feedback b-ac-tx" : "b-feedback"}>
          {v ? <>1RM {fmt1(v)} kg{va ? ` · ${v >= va ? "+" : "−"}${fmt1(Math.abs(v - va))}` : ""}{cierra ? " · cierra el ciclo" : ""}</> : r > 0 ? `${r} repeticiones` : "Escribe las repeticiones"}
        </div>
        <div className="b-sub">{l ? `La última: ${setTxt(l)}` : "Primera vez"}{otra ? ` · con ${fmt(e.peso)} kg hiciste ${otra.reps}` : ""}</div>
      </div>
      <div className="b-teclas">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", enPeso ? "," : "", "0", "⌫"].map((k, i) => (k ? <button key={i} onClick={() => tecla(k)} aria-label={k === "⌫" ? "Borrar" : k === "," ? "Coma" : k}>{k}</button> : <span key={i} />))}
      </div>
      <button className="b-btn b-guardar" onClick={guardar}>{e.reps ? "Guardar serie" : "Guardar peso"}</button>
      {set.done && <button className="b-btn2" onClick={borrar}>Borrar esta serie</button>}
    </>
  );
}

/* ---------- fin de ciclo */
function FinCiclo({ hoja: { ex }, cerrar, aviso }) {
  const cs = cycles(ex), n = cs.length, c = cs[n - 1];
  const [peso, setPeso] = useState(() => inicioPropuesto(ex));
  const poner = (p) => { S.P.nextStart[S.P.atleta + "|" + ex] = { peso: p, after: todayISO() }; save(); cerrar(); cambiado(); aviso(`La próxima vez, ${fmt(p)} kg`); };
  return (
    <>
      <div><h2 className="b-h1 b-h1-hoja">Ciclo {n} terminado</h2><p className="b-sub">{ex}: {setTxt(c.ultima)}. Has bajado de {REPS_CORTE} repeticiones, así que toca volver a empezar con menos peso.</p></div>
      <div className="b-stats">
        <div className="b-stat"><span className="b-sub">Entrenos</span><b>{c.n}</b></div>
        <div className="b-stat"><span className="b-sub">Peso</span><b>{fmt(c.desde)} → {fmt(c.ultima.peso)}</b></div>
        <div className="b-stat"><span className="b-sub">Mejor 1RM</span><b>{c.best ? fmt1(c.best) : "–"}</b></div>
      </div>
      <div><div className="b-t b-mb">El ciclo {n + 1} empieza en</div>
        <div className="b-stepper">
          <button onClick={() => setPeso(vecino(ex, peso, -1))} aria-label="Bajar">−{fmt(peso - vecino(ex, peso, -1))}</button>
          <span className="b-wval">{fmt(peso)} <small>kg</small></span>
          <button onClick={() => setPeso(vecino(ex, peso, 1))} aria-label="Subir">+{fmt(vecino(ex, peso, 1) - peso)}</button>
        </div>
      </div>
      <button className="b-btn" onClick={() => poner(peso)}>Empezar en {fmt(peso)} kg</button>
      <button className="b-btn2" onClick={() => poner(vecino(ex, c.ultima.peso, 1))}>Seguir subiendo: {fmt(vecino(ex, c.ultima.peso, 1))} kg</button>
    </>
  );
}

/* ---------- cambiar el entreno de hoy */
function Rutina({ cerrar }) {
  const usar = (ejs) => { usarRutina(ejs); cerrar(); cambiado(); };
  const actual = getPlan().items.map((i) => i.ej).join("|");
  return (
    <>
      <Titulo>¿Qué entrenas hoy?</Titulo>
      <div className="b-lista-opciones">
        {misRutinas().map((r) => (
          <button key={r.ejercicios.join("|")} className="b-opcion" onClick={() => usar(r.ejercicios)}>
            <span className="b-crece"><span className="b-t">{r.ejercicios.join(", ")}</span><span className="b-sub">Último día: {fDate(r.ultima)}</span></span>
            {r.ejercicios.join("|") === actual && <span className="b-ac-tx"><Icono n="check" /></span>}
          </button>
        ))}
        <button className="b-opcion" onClick={() => usar([])}><span className="b-t">Empezar en blanco</span></button>
      </div>
    </>
  );
}

/* ---------- añadir ejercicio */
function Ejercicio({ cerrar }) {
  const [t, setT] = useState(""), usados = getPlan().items.map((i) => i.ej), q = norm(t);
  const mios = exercisesOf(), todos = [...mios, ...nombresEjercicios().filter((n) => !mios.includes(n))];
  const lista = todos.filter((n) => !usados.includes(n) && (!q || norm(n).includes(q) || aliasHit(n, q)));
  const elegir = (n) => { anadirEjercicio(n); cerrar(); cambiado(); };
  return (
    <>
      <Titulo>Añadir ejercicio</Titulo>
      <input className="b-input" value={t} onChange={(e) => setT(e.target.value)} placeholder="Buscar o escribir uno nuevo" aria-label="Buscar ejercicio" autoComplete="off" />
      <div className="b-lista-opciones b-fija">
        {q && !todos.some((n) => norm(n) === q) && <button className="b-opcion" onClick={() => elegir(cap(t.trim()))}><span className="b-ac-tx">Crear «{cap(t.trim())}»</span></button>}
        {lista.map((n) => <button key={n} className="b-opcion" onClick={() => elegir(n)}>{n}</button>)}
      </div>
    </>
  );
}

/* ---------- un día del historial */
function Dia({ hoja, cerrar, aviso }) {
  const [seguro, setSeguro] = useState(false);
  const s = sesionesDe().find((x) => x.fecha === hoja.fecha);
  if (!s) return null;
  const exs = [...new Set(s.series.map((x) => x.ejercicio))];
  return (
    <>
      <Titulo>{cap(diaSemana(s.fecha))} {fDate(s.fecha, true)}</Titulo>
      <div className="b-detalle">{exs.map((e) => <div key={e}><span className="b-t">{e}</span><span className="b-sub">{s.series.filter((x) => x.ejercicio === e).map(setTxt).join(" · ")}</span></div>)}</div>
      {!seguro ? <button className="b-btn2" onClick={() => setSeguro(true)}>Borrar este entreno</button> : (
        <><p className="b-t">Se borra para siempre. ¿Seguro?</p>
          <button className="b-btn" onClick={() => { borrarSesion(s.fecha); cerrar(); cambiado(); aviso("Entreno borrado"); }}>Sí, borrar</button>
          <button className="b-btn2" onClick={() => setSeguro(false)}>No, dejarlo</button></>
      )}
    </>
  );
}

/* ---------- quién entrena */
function Atleta({ cerrar }) {
  const [nuevo, setNuevo] = useState("");
  const elegir = (a) => { S.P.atleta = a; save(); cerrar(); cambiado(); };
  const anadir = () => { const v = nuevo.trim().toLowerCase().replace(/\|/g, ""); if (!v) return; if (!S.P.atletas.includes(v)) S.P.atletas.push(v); elegir(v); };
  return (
    <>
      <Titulo>¿Quién entrena?</Titulo>
      <div>{S.P.atletas.map((a) => <button key={a} className="b-opcion" onClick={() => elegir(a)}><span>{cap(a)}</span>{a === S.P.atleta && <span className="b-ac-tx"><Icono n="check" /></span>}</button>)}</div>
      <form className="b-form" onSubmit={(e) => { e.preventDefault(); anadir(); }}>
        <input className="b-input" value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Nombre" aria-label="Nombre de otra persona" />
        <button className="b-btn2">Añadir persona</button>
      </form>
    </>
  );
}

/* ---------- peso corporal */
function PesoCorporal({ cerrar }) {
  const [v, setV] = useState(fmt(S.P.pc[S.P.atleta]));
  const guardar = (e) => { e.preventDefault(); const n = aNumero(v); S.P.pc[S.P.atleta] = n > 0 ? n : null; save(); cerrar(); cambiado(); };
  return (
    <form className="b-form" onSubmit={guardar}>
      <Titulo>Tu peso corporal</Titulo>
      <label className="b-campo">Kilos<input className="b-input" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} autoFocus /></label>
      <p className="b-sub">Se suma al lastre para calcular el 1RM de dominadas y fondos.</p>
      <button className="b-btn">Guardar</button>
    </form>
  );
}

/* ---------- cuánto subes */
function Saltos({ abrir }) {
  return (
    <>
      <Titulo>Cuánto subes en cada ejercicio</Titulo>
      <div className="b-lista-opciones">
        {exercisesOf().filter((e) => conCiclos(e) && !isBody(e)).map((e) => {
          const [t, sub] = textoSalto(e);
          return <button key={e} className="b-opcion" onClick={() => abrir({ tipo: "salto", ex: e, vuelve: true })}><span className="b-crece"><span className="b-t">{e}</span><span className="b-sub">{sub}</span></span><span className="b-salto">{t}</span></button>;
        })}
      </div>
    </>
  );
}
function Salto({ hoja: { ex, vuelve }, cerrar, abrir, aviso }) {
  const m = saltoManual(ex), auto = m ? null : saltoDe(ex);
  const [modo, setModo] = useState(!m ? "auto" : m.pesos ? "pesos" : "salto");
  const [salto, setSalto] = useState(m && m.salto ? fmt(m.salto) : ""), [pesos, setPesos] = useState(m && m.pesos ? m.pesos.map(fmt).join("  ") : ""), [msg, setMsg] = useState("");
  const guardar = (ev) => {
    ev.preventDefault();
    let v = null;
    if (modo === "salto") { const n = aNumero(salto); if (!(n > 0 && n <= 100)) return setMsg("Escribe cuántos kilos subes, por ejemplo 1,25"); v = { salto: n }; }
    if (modo === "pesos") {
      const ps = [...new Set(pesos.split(/[\s;]+/).map((x) => aNumero(x.replace(/,$/, ""))).filter((x) => x > 0))].sort((a, b) => a - b);
      if (ps.length < 2) return setMsg("Escribe al menos dos pesos, separados por espacios"); v = { pesos: ps };
    }
    ponerSalto(ex, v); cambiado(); aviso("Guardado");
    if (vuelve) abrir({ tipo: "saltos" }); else cerrar();
  };
  const Op = ({ k, t, sub }) => (
    <label className="b-radio"><input type="radio" name="modo" checked={modo === k} onChange={() => { setModo(k); setMsg(""); }} /><span className="b-crece"><span className="b-t">{t}</span><span className="b-sub">{sub}</span></span></label>
  );
  return (
    <form className="b-form" onSubmit={guardar}>
      <Titulo>{ex}</Titulo>
      <div>
        {Op({ k: "auto", t: "Automático", sub: auto && auto.origen === "aprendido" ? `Ahora mismo, +${fmt(auto.salto)} kg` : "Aprende de lo que vas subiendo" })}
        {Op({ k: "salto", t: "Siempre el mismo salto", sub: "Por ejemplo, 1,25 kg" })}
        {Op({ k: "pesos", t: "Los pesos que hay", sub: "Para máquinas y mancuernas con pesos sueltos" })}
      </div>
      {modo === "salto" && <label className="b-campo">Kilos que subes<input className="b-input" inputMode="decimal" value={salto} onChange={(e) => setSalto(e.target.value)} /></label>}
      {modo === "pesos" && <label className="b-campo">Pesos, separados por espacios<input className="b-input" value={pesos} onChange={(e) => setPesos(e.target.value)} placeholder="32  39  45  52" /></label>}
      {msg && <p className="b-error" role="alert">{msg}</p>}
      <button className="b-btn">Guardar</button>
    </form>
  );
}

/* ---------- nube */
function Nube({ abrir, aviso }) {
  const [url, setUrl] = useState(""), [clave, setClave] = useState(""), [msg, setMsg] = useState("");
  const seguir = (ev) => { ev.preventDefault(); const r = revisarNube(url, clave); if (r.error) return setMsg(r.error); Store.configurar(r.url, r.key); abrir({ tipo: "entrar" }); };
  return (
    <form className="b-form" onSubmit={seguir}>
      <Titulo>Conectar mi Supabase</Titulo>
      <ol className="b-pasos">
        <li>Crea un proyecto en supabase.com</li>
        <li>Copia el SQL, pégalo en su SQL Editor y pulsa Run</li>
        <li>En Connect están los dos datos de abajo</li>
      </ol>
      <button type="button" className="b-btn2" onClick={() => navigator.clipboard.writeText(SQL).then(() => aviso("SQL copiado"), () => setMsg("No se pudo copiar. Está en supabase/bilbo.sql del repositorio"))}>Copiar el SQL</button>
      <label className="b-campo">Project URL<input className="b-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://….supabase.co" autoCapitalize="none" autoCorrect="off" /></label>
      <label className="b-campo">Publishable key<input className="b-input" value={clave} onChange={(e) => setClave(e.target.value)} placeholder="sb_publishable_…" autoCapitalize="none" autoCorrect="off" /></label>
      {msg && <p className="b-error" role="alert">{msg}</p>}
      <button className="b-btn">Seguir</button>
    </form>
  );
}
function Entrar({ cerrar, abrir, aviso }) {
  const listo = () => { const n = Store.estado.rescatadas; cerrar(); cambiado(); aviso(n ? `Conectado. ${n} entrenos subidos` : "Conectado"); };
  return <><Titulo>Entrar en tu Supabase</Titulo><FormularioEntrar alEntrar={listo} />{!Store.fija && !Store.estado.sesion && <button className="b-mini" onClick={async () => { await Store.desconectar(); abrir({ tipo: "nube" }); }}>Cambiar la dirección o la clave</button>}</>;
}
function Desconectar({ cerrar, aviso }) {
  const n = Store.pendientes;
  return (
    <>
      <Titulo>¿Dejar de usar Supabase?</Titulo>
      <p className="b-sub">Tus entrenos siguen en este móvil y también en tu Supabase. Solo se deja de subir lo nuevo.{n ? ` Hay ${n} sin subir: se quedan aquí.` : ""}</p>
      <button className="b-btn" onClick={async () => { await Store.desconectar(); cerrar(); aviso("Ahora se guarda solo aquí"); }}>Dejar de usarlo</button>
      <button className="b-btn2" onClick={cerrar}>Cancelar</button>
    </>
  );
}

/* ---------- copia pegada */
function PegarCopia({ cerrar, aviso }) {
  const [txt, setTxt] = useState(""), [msg, setMsg] = useState("");
  const traer = () => { try { const r = importar(txt); cerrar(); cambiado(); aviso(r.nuevas || r.completadas ? `${r.nuevas} nuevos, ${r.completadas} completados` : "Ya lo tenías todo"); } catch { setMsg("Ese texto no es una copia de Bilbo"); } };
  return (
    <>
      <Titulo>Pegar una copia</Titulo>
      <textarea className="b-input b-textarea" aria-label="Texto de la copia" value={txt} onChange={(e) => setTxt(e.target.value)} />
      {msg && <p className="b-error" role="alert">{msg}</p>}
      <button className="b-btn" onClick={traer} disabled={!txt.trim()}>Añadir lo que falte</button>
    </>
  );
}
