// Apuntar por texto: «Banca: 67,5×25, 90×10».
import { useState } from "react";
import { parseText, anadirTexto, setTxt, cambiado } from "./logica.js";
import { Volver } from "./comun.jsx";

export default function Texto({ volver, aviso }) {
  const [txt, setT] = useState("");
  const res = parseText(txt), n = res.filter((r) => !r.err).reduce((a, r) => a + r.sets.length, 0);
  const anadir = () => { anadirTexto(txt); cambiado(); volver(); aviso(n === 1 ? "Serie añadida" : n + " series añadidas"); };
  return (
    <div className="b-columna">
      <Volver titulo="Apuntar por texto" onClick={volver} />
      <div className="b-bloque-texto">
        <label className="b-sub" htmlFor="b-txt">Una línea por ejercicio. También puedes dictarlo con el micro del teclado</label>
        <textarea id="b-txt" className="b-input b-textarea" autoFocus value={txt} onChange={(e) => setT(e.target.value)} placeholder={"Banca: 67,5×25, 90×10\nDominadas: B×21"} />
        {res.map((r, i) => (
          <div key={i} className={"b-tarjeta" + (r.err ? " b-aviso" : "")}>
            <span className="b-t">{r.ex || r.raw}</span><span className={r.err ? "" : "b-sub"}>{r.err || r.sets.map(setTxt).join(" · ")}</span>
          </div>
        ))}
        <button className="b-btn" onClick={anadir} disabled={!n}>{n === 1 ? "Añadir 1 serie a hoy" : n ? `Añadir ${n} series a hoy` : "Añadir a hoy"}</button>
      </div>
    </div>
  );
}
