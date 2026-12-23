// Bilbo: qué peso toca hoy, apuntar las series y ver cómo progresas.
import { useCallback, useEffect, useRef, useState } from "react";
import { cambiado } from "./logica.js";
import { Store } from "./store.js";
import { useBilbo, Icono } from "./comun.jsx";
import Hoy from "./Hoy.jsx";
import Progreso from "./Progreso.jsx";
import Historial from "./Historial.jsx";
import Ajustes from "./Ajustes.jsx";
import Texto from "./Texto.jsx";
import Hoja from "./Hojas.jsx";
import Entrar from "./Entrar.jsx";

const PESTANAS = [["hoy", "Hoy"], ["progreso", "Progreso"], ["historial", "Historial"]];

export default function Bilbo() {
  useBilbo();
  const [estado, setEstado] = useState("cargando"); // cargando · entrar · listo
  const [tab, setTab] = useState("hoy");
  const [hoja, setHoja] = useState(null);
  const [prog, setProg] = useState({ ex: null, rango: "todo" });
  const [filtro, setFiltro] = useState({ ex: "", periodo: "" });
  const [toast, setToast] = useState("");
  const vista = useRef(null), tToast = useRef(null), volverA = useRef("hoy"), empezado = useRef(false);

  const aviso = useCallback((t) => {
    setToast(t); clearTimeout(tToast.current);
    tToast.current = setTimeout(() => setToast(""), 2400);
  }, []);
  const cerrar = useCallback(() => setHoja(null), []);

  useEffect(() => {
    if (empezado.current) return;
    empezado.current = true;
    Store.iniciar().then((x) => { setEstado(x); cambiado(); });
  }, []);

  const irA = (id) => {
    if (PESTANAS.some(([p]) => p === tab)) volverA.current = tab;
    setTab(id); setHoja(null); vista.current?.scrollTo(0, 0);
  };
  const volver = () => irA(volverA.current);

  if (estado === "cargando") return <div className="bilbo"><div className="b-vacio">Cargando…</div></div>;
  if (estado === "entrar") return <div className="bilbo"><div className="b-vista"><Entrar alEntrar={() => setEstado("listo")} /></div></div>;

  return (
    <div className="bilbo">
      <nav className="b-nav" aria-label="Secciones">
        <span className="b-marca">Bilbo</span>
        <div className="b-pestanas">
          {PESTANAS.map(([id, nombre]) => (
            <button key={id} className={tab === id ? "b-on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => irA(id)}><Icono n={id} t={22} />{nombre}</button>
          ))}
        </div>
      </nav>
      <main className="b-vista" ref={vista}>
        <Nube abrir={setHoja} />
        {tab === "hoy" && <Hoy abrir={setHoja} irA={irA} />}
        {tab === "progreso" && <Progreso abrir={setHoja} irA={irA} prog={prog} setProg={setProg} />}
        {tab === "historial" && <Historial abrir={setHoja} irA={irA} filtro={filtro} setFiltro={setFiltro} />}
        {tab === "ajustes" && <Ajustes volver={volver} abrir={setHoja} aviso={aviso} />}
        {tab === "texto" && <Texto volver={volver} aviso={aviso} />}
      </main>
      {hoja && <Hoja key={hoja.tipo + (hoja.s ?? "") + (hoja.i ?? "") + (hoja.ex ?? "")} hoja={hoja} cerrar={cerrar} abrir={setHoja} aviso={aviso} />}
      {toast && <div className="b-toast" role="status">{toast}</div>}
    </div>
  );
}

// Solo aparece cuando algo no se ha podido subir. Lo apuntado siempre está en el móvil.
function Nube({ abrir }) {
  const { error, sesion, sincronizando } = Store.estado, n = Store.pendientes;
  if (!Store.conNube || (sincronizando && !error)) return null;
  const faltan = n ? ` · ${n} ${n === 1 ? "entreno" : "entrenos"} por subir` : "";
  if (error === "red") return n ? <div className="b-franja" role="status">Sin conexión{faltan}. Está guardado aquí</div> : null;
  if (error) return <div className="b-franja" role="status"><span>No se pudo subir{faltan}. Está guardado aquí</span><button onClick={() => Store.sincronizar()}>Reintentar</button></div>;
  if (!sesion) return <div className="b-franja" role="status"><span>Falta entrar en tu cuenta{faltan}. Todo sigue aquí</span><button onClick={() => abrir({ tipo: "entrar" })}>Entrar</button></div>;
  return null;
}
