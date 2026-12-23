// Ajustes: tu peso, quién entrena, cuánto subes, dónde se guarda y la copia.
import { useEffect, useReducer, useRef } from "react";
import { S, cap, fmt, exercisesOf, saltoManual, conCiclos, isBody, textoCopia, todayISO, importar, cambiado } from "./logica.js";
import { Store } from "./store.js";
import { Volver, Icono } from "./comun.jsx";
import { Instalar } from "./instalar.js";

const Fila = ({ t, sub, valor, onClick }) => (
  <button className="b-ajuste" onClick={onClick}>
    <span className="b-crece"><span className="b-t">{t}</span>{sub && <span className="b-sub">{sub}</span>}</span>
    {valor && <span className="b-sub">{valor}</span>}<span className="b-mu"><Icono n="derecha" t={16} /></span>
  </button>
);

export default function Ajustes({ volver, abrir, aviso }) {
  const [, tick] = useReducer((n) => n + 1, 0), fichero = useRef(null);
  useEffect(() => Instalar.suscribir(tick), []);
  const amano = exercisesOf().filter((e) => saltoManual(e)).length, pc = S.P.pc[S.P.atleta], varios = S.P.atletas.length > 1;

  const guardarCopia = async () => {
    const nombre = `bilbo-${todayISO()}.json`, f = new File([textoCopia()], nombre, { type: "application/json" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = nombre; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); aviso("Copia guardada en Descargas");
  };
  const traer = async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      const r = importar(await f.text()); cambiado();
      aviso(r.nuevas || r.completadas ? `${r.nuevas} entrenos nuevos${r.completadas ? `, ${r.completadas} completados` : ""}` : "Ya lo tenías todo");
    } catch { aviso("Ese archivo no es una copia de Bilbo"); }
  };

  return (
    <div className="b-columna">
      <Volver titulo="Ajustes" onClick={volver} />
      <div className="b-lista">
        <div className="b-grupo">
          <Fila t="Peso corporal" sub="Para el 1RM de dominadas y fondos" valor={pc ? fmt(pc) + " kg" : "Sin poner"} onClick={() => abrir({ tipo: "pesoCorporal" })} />
          <Fila t="Quién entrena" valor={varios ? `${S.P.atletas.length} personas` : cap(S.P.atleta)} onClick={() => abrir({ tipo: "atleta" })} />
          {exercisesOf().some((e) => conCiclos(e) && !isBody(e)) && <Fila t="Cuánto subes en cada ejercicio" valor={amano ? `${amano} a mano` : "Automático"} onClick={() => abrir({ tipo: "saltos" })} />}
        </div>

        {!Instalar.instalada && (
          <div className="b-tarjeta">
            <h2 className="b-t">Instalar en el móvil</h2>
            <p className="b-sub">{Instalar.iphone ? "En Safari, pulsa Compartir y después «Añadir a pantalla de inicio»." : Instalar.conBoton ? "Se abre como una app y funciona sin conexión." : "En el menú del navegador, pulsa «Instalar aplicación» o «Añadir a pantalla de inicio»."}</p>
            {Instalar.conBoton && <button className="b-btn2 b-mt" onClick={() => Instalar.pedir()}>Instalar</button>}
          </div>
        )}

        <div className="b-tarjeta">
          <h2 className="b-t">Dónde se guarda</h2>
          {!Store.conNube ? (
            <><p className="b-sub">Solo en este móvil. Con un Supabase tuyo lo ves también en otros aparatos.</p>
              <button className="b-btn2 b-mt" onClick={() => abrir({ tipo: "nube" })}>Conectar mi Supabase</button></>
          ) : (
            <><p className="b-sub">En este móvil y en tu Supabase{Store.estado.email ? `, con ${Store.estado.email}` : ""}.{" "}
              {!Store.estado.sesion ? "Falta entrar." : Store.pendientes ? `${Store.pendientes} por subir.` : Store.estado.error ? "Ahora mismo no hay conexión con él." : "Todo subido."}</p>
              {!Store.estado.sesion && <button className="b-btn b-mt" onClick={() => abrir({ tipo: "entrar" })}>Entrar</button>}
              {!Store.fija && <button className="b-btn2 b-mt" onClick={() => abrir({ tipo: "desconectar" })}>Dejar de usar Supabase</button>}</>
          )}
        </div>

        <div className="b-tarjeta">
          <h2 className="b-t">Copia de seguridad</h2>
          <p className="b-sub">Al traer una copia se añade lo que falte. No se borra nada.</p>
          <div className="b-fila b-hueco8 b-mt">
            <button className="b-btn2" onClick={guardarCopia}>Guardar copia</button>
            <button className="b-btn2" onClick={() => fichero.current.click()}>Traer copia</button>
          </div>
          <input ref={fichero} type="file" accept=".json,application/json,text/plain" hidden onChange={traer} />
          <button className="b-mini b-mt" onClick={() => abrir({ tipo: "pegarCopia" })}>Pegar una copia como texto</button>
        </div>
      </div>
    </div>
  );
}
