// Entrar en la cuenta: con Google o con correo y contraseña, según cómo esté montado el Supabase.
import { useState } from "react";
import { Store } from "./store.js";

export function FormularioEntrar({ alEntrar }) {
  const [email, setEmail] = useState(""), [clave, setClave] = useState("");
  const [msg, setMsg] = useState(""), [ocupado, setOcupado] = useState(false);
  if (Store.acceso === "google") {
    const google = async () => { const e = await Store.entrarConGoogle(); if (e) setMsg(e); };
    return (
      <>
        <button className="b-btn b-google" onClick={google}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
          Entrar con Google
        </button>
        {msg && <p className="b-error" role="alert">{msg}</p>}
      </>
    );
  }
  const enviar = async (nueva) => {
    if (!email.trim() || !clave) { setMsg("Escribe tu correo y tu contraseña"); return; }
    setOcupado(true); setMsg("");
    const e = await Store.entrar(email.trim(), clave, nueva);
    setOcupado(false);
    if (e) setMsg(e); else alEntrar();
  };
  return (
    <form className="b-form" onSubmit={(e) => { e.preventDefault(); enviar(false); }}>
      <label className="b-campo">Correo<input className="b-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="b-campo">Contraseña<input className="b-input" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} /></label>
      {msg && <p className="b-error" role="alert">{msg}</p>}
      <button className="b-btn" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
      <button className="b-btn2" type="button" disabled={ocupado} onClick={() => enviar(true)}>Crear cuenta</button>
    </form>
  );
}

export default function Entrar({ alEntrar }) {
  return (
    <div className="b-columna b-login">
      <h1 className="b-h1">Bilbo</h1>
      <p className="b-sub">Qué peso toca hoy y cómo progresas.</p>
      <FormularioEntrar alEntrar={alEntrar} />
      {Store.estado.error === "red" && <p className="b-error" role="alert">No hay conexión. Vuelve a intentarlo cuando la tengas</p>}
    </div>
  );
}
