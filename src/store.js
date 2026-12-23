// Dónde se guarda. Siempre en el móvil, al momento. Si además hay un Supabase, se sube por detrás:
// lo que no se pudo subir queda apuntado y se reintenta, y al juntar no se pierde lo de ninguno de los dos lados.
import { clave, mismasSeries, fusionarSeries, ultimaTanda } from "./fusion.js";

const env = import.meta.env || {};
const DE_FABRICA = {
  url: env.VITE_SUPABASE_URL || "",
  key: env.VITE_SUPABASE_KEY || "",
};
const K = { nube: "bilbo-nube-v1", pend: "bilbo-pendientes-v1", ajustes: "bilbo-ajustes-pendientes-v1", dueno: "bilbo-dueno" };
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const poner = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin sitio en el móvil */ } };

const fija = !!(DE_FABRICA.url && DE_FABRICA.key);
let cfg = fija ? DE_FABRICA : leer(K.nube);
let app = null, sb = null, uid = null;
let subiendo = null, repetir = false, tAjustes = null, tReintento = null;
const oyentes = new Set();
const estado = { email: null, sesion: false, error: null, sincronizando: false };
const avisar = () => oyentes.forEach((f) => f());
const cambia = (x) => { Object.assign(estado, x); avisar(); };

const pendientes = () => leer(K.pend) || {};
const copia = (x) => JSON.parse(JSON.stringify(x));
function must(res) { if (res.error) throw res.error; return res.data; }

/* ---------- configuración */
// La clave que va en el móvil es la pública. La secreta abre todos los datos sin permiso: no se acepta.
export function revisarNube(url, key) {
  let u;
  try { u = new URL(String(url).trim()); } catch { return { error: "Esa dirección no vale. Es la «Project URL»: https://algo.supabase.co" }; }
  if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) return { error: "La dirección tiene que empezar por https://" };
  const k = String(key).trim();
  if (/^sb_secret_/.test(k)) return { error: "Esa es la clave secreta. Pega la pública, la que empieza por sb_publishable_" };
  if (/^eyJ/.test(k)) {
    try { if (JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role !== "anon") return { error: "Esa clave es la secreta (service_role). Pega la pública (anon)" }; }
    catch { return { error: "Esa clave está incompleta" }; }
  } else if (!/^sb_publishable_\w+/.test(k)) return { error: "Esa clave no parece la pública de Supabase: empieza por sb_publishable_" };
  return { url: u.origin, key: k };
}

async function cliente() {
  if (sb || !cfg) return sb;
  const { createClient } = await import("@supabase/supabase-js");
  sb = createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return sb;
}

/* ---------- arranque */
// Devuelve "listo" o "entrar". Quien ya entró alguna vez en este móvil nunca se queda fuera por falta de conexión.
async function iniciar() {
  if (!cfg) return "listo";
  addEventListener("online", sincronizar);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); });
  if (leer(K.dueno)) { sincronizar(); return "listo"; }
  try { await sesion(); } catch (e) { cambia({ error: "red" }); }
  if (uid) { await sincronizar(); return "listo"; }
  return fija ? "entrar" : "listo";
}

async function sesion() {
  await cliente();
  const { data, error } = await sb.auth.getSession();
  if (data.session) { uid = data.session.user.id; cambia({ sesion: true, email: data.session.user.email || null }); return true; }
  uid = null;
  if (error && error.name === "AuthRetryableFetchError") throw error;
  cambia({ sesion: false });
  return false;
}

/* ---------- leer la nube */
const COLUMNAS = "id, fecha, atleta, bilbo_series(id, orden, ejercicio, peso, reps)";
const aSesion = (s) => ({
  fecha: s.fecha, atleta: s.atleta,
  series: ultimaTanda(s.bilbo_series || []).map((x) => ({ ejercicio: x.ejercicio, peso: x.peso == null ? null : Number(x.peso), reps: x.reps })),
});
async function leerNube() {
  const ej = must(await sb.from("bilbo_ejercicios").select("nombre, incremento").order("nombre"));
  const ses = [];
  for (let de = 0; ; de += 500) {
    const pag = must(await sb.from("bilbo_sesiones").select(COLUMNAS).order("fecha").order("id").range(de, de + 499));
    ses.push(...pag);
    if (pag.length < 500) break;
  }
  const aj = must(await sb.from("bilbo_ajustes").select("datos").maybeSingle());
  return {
    ejercicios: ej.map((e) => ({ nombre: e.nombre, incremento: e.incremento == null ? null : Number(e.incremento) })),
    sesiones: ses.map(aSesion).filter((s) => s.series.length),
    prefs: aj ? aj.datos : null,
  };
}

/* ---------- juntar móvil y nube */
let enMarcha = null;
function sincronizar() {
  if (!cfg) return Promise.resolve();
  if (!enMarcha) enMarcha = hacerSync().finally(() => { enMarcha = null; });
  return enMarcha;
}
async function hacerSync() {
  cambia({ sincronizando: true });
  // sin red, entrar puede tardar medio minuto en rendirse: a los 3 segundos ya se dice
  const lento = setTimeout(() => cambia({ error: estado.error || "red" }), 3000);
  try {
    if (!(await sesion())) { cambia({ error: null }); return; }
    const dueno = leer(K.dueno);
    if (dueno && dueno !== uid) {
      // otra cuenta en el mismo móvil: lo anterior se aparta, no se mezcla ni se borra
      poner("bilbo-apartado-" + dueno, { db: app.leer().DB, prefs: app.leer().P, pendientes: pendientes() });
      poner(K.pend, null); poner(K.ajustes, null);
      app.recibir({ db: { ejercicios: [], sesiones: [] }, prefs: {} });
    }
    const primera = dueno !== uid;
    const nube = await leerNube();
    const { DB, P } = app.leer(), pend = pendientes();
    const N = new Map(nube.sesiones.map((s) => [clave(s), s])), M = new Map(DB.sesiones.map((s) => [clave(s), s]));
    let rescatadas = 0;
    if (primera) for (const [k, m] of M) {
      // lo apuntado antes de conectar, o lo que solo estaba en este móvil, también se sube
      const n = N.get(k);
      if (k in pend || (n && mismasSeries(fusionarSeries(undefined, m.series, n.series), n.series))) continue;
      pend[k] = { base: "?" }; if (!n) rescatadas++;
    }
    poner(K.pend, pend);
    for (const k of Object.keys(pend)) {
      const n = N.get(k), m = M.get(k), [fecha, atleta] = k.split("|");
      const series = fusionarSeries(pend[k].base === "?" ? undefined : pend[k].base, m ? m.series : [], n ? n.series : []);
      if (series.length) N.set(k, { fecha, atleta, series }); else N.delete(k);
    }
    const ajustesMios = leer(K.ajustes) || !nube.prefs;
    const nombres = new Set(nube.ejercicios.map((e) => e.nombre));
    app.recibir({
      db: { ejercicios: [...nube.ejercicios, ...DB.ejercicios.filter((e) => !nombres.has(e.nombre))], sesiones: [...N.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)) },
      prefs: ajustesMios ? P : nube.prefs,
    });
    if (primera && !nube.prefs) poner(K.ajustes, true);
    poner(K.dueno, uid);
    estado.rescatadas = rescatadas;
    cambia({ error: null });
    await subir();
  } catch (e) { fallo(e); } finally { clearTimeout(lento); cambia({ sincronizando: false }); }
}
function fallo(e) {
  console.warn("[bilbo] sin sincronizar:", e && (e.message || e));
  const red = !navigator.onLine || /fetch|network|load failed/i.test(String(e && e.message));
  cambia({ error: red ? "red" : "nube", detalle: red ? null : String((e && e.message) || e) });
  clearTimeout(tReintento);
  tReintento = setTimeout(sincronizar, 30000);
}

/* ---------- escribir en la nube */
// Se llama antes de cambiar un día: recuerda cómo estaba en la nube para poder juntarlo después.
function marcar(k, base) {
  if (!cfg) return;
  const p = pendientes();
  if (!(k in p)) { p[k] = { base: base ? copia(base) : null }; poner(K.pend, p); }
}
function subir() {
  if (!cfg) return Promise.resolve();
  if (!uid) return estado.error ? Promise.resolve() : sincronizar();
  if (subiendo) { repetir = true; return subiendo; }
  subiendo = (async () => {
    do { repetir = false; await vaciarCola(); } while (repetir);
  })().then(() => cambia({ error: null }), fallo).finally(() => { subiendo = null; });
  avisar();
  return subiendo;
}
async function vaciarCola() {
  for (const k of Object.keys(pendientes())) {
    const [fecha, atleta] = k.split("|");
    const enviada = (app.leer().DB.sesiones.find((s) => clave(s) === k) || { series: [] }).series;
    await subirDia(fecha, atleta, copia(enviada), pendientes()[k].base);
    // si mientras tanto se apuntó otra serie, el día sigue pendiente con lo recién subido como base
    const ahora = (app.leer().DB.sesiones.find((s) => clave(s) === k) || { series: [] }).series, p = pendientes();
    if (mismasSeries(ahora, enviada)) delete p[k]; else { p[k] = { base: copia(enviada) }; repetir = true; }
    poner(K.pend, p);
  }
  if (leer(K.ajustes)) await subirAjustes();
}
async function subirDia(fecha, atleta, mias, base) {
  const hay = must(await sb.from("bilbo_sesiones").select(COLUMNAS).eq("fecha", fecha).eq("atleta", atleta).maybeSingle());
  const series = fusionarSeries(base === "?" ? undefined : base, mias, hay ? aSesion(hay).series : []);
  if (!series.length) { if (hay) must(await sb.from("bilbo_sesiones").delete().eq("id", hay.id)); return; }
  const viejas = hay ? hay.bilbo_series.map((x) => x.id) : [];
  if (hay && mismasSeries(series, aSesion(hay).series) && viejas.length === series.length) return;
  const { id } = hay || must(await sb.from("bilbo_sesiones").upsert({ user_id: uid, fecha, atleta }, { onConflict: "user_id,fecha,atleta" }).select("id").single());
  // primero entra lo nuevo y después sale lo viejo: si se corta en medio, no se pierde nada
  must(await sb.from("bilbo_series").insert(series.map((x, i) => ({ sesion_id: id, orden: i + 1, ejercicio: x.ejercicio, peso: x.peso, reps: x.reps }))));
  if (viejas.length) must(await sb.from("bilbo_series").delete().in("id", viejas));
}
async function subirAjustes() {
  const { P, DB } = app.leer(), v = leer(K.ajustes);
  must(await sb.from("bilbo_ajustes").upsert({ user_id: uid, datos: copia(P) }, { onConflict: "user_id" }));
  if (DB.ejercicios.length) must(await sb.from("bilbo_ejercicios").upsert(DB.ejercicios.map((e) => ({ user_id: uid, nombre: e.nombre, incremento: e.incremento })), { onConflict: "user_id,nombre" }));
  if (leer(K.ajustes) === v) poner(K.ajustes, null);
}
function ajustesCambiados() {
  if (!cfg) return;
  poner(K.ajustes, Date.now());
  clearTimeout(tAjustes); tAjustes = setTimeout(subir, 1200);
}

/* ---------- entrar y salir */
const TRADUCE = [[/invalid login/i, "El correo o la contraseña no coinciden"], [/not confirmed/i, "Falta confirmar el correo: abre el mensaje que te ha mandado Supabase"],
  [/signups? not allowed|signup.*disabled/i, "Ese Supabase no deja crear cuentas nuevas"], [/already registered/i, "Ese correo ya tiene cuenta: pulsa Entrar"],
  [/password should|weak/i, "La contraseña es muy corta: pon al menos 6 letras o números"], [/fetch|network|load failed/i, "No hay conexión con tu Supabase. Revisa la dirección"],
  [/api key/i, "Tu Supabase no reconoce esa clave"], [/rate limit/i, "Demasiados intentos seguidos. Espera unos minutos"]];
const enCristiano = (e) => { const m = String((e && e.message) || e); const t = TRADUCE.find(([r]) => r.test(m)); return t ? t[1] : m; };

async function entrar(email, clave1, nueva) {
  try {
    await cliente();
    const r = nueva ? await sb.auth.signUp({ email, password: clave1 }) : await sb.auth.signInWithPassword({ email, password: clave1 });
    if (r.error) return enCristiano(r.error);
    if (!r.data.session) return "Cuenta creada. Confírmala desde el correo que te ha llegado y vuelve a entrar";
    await sincronizar();
    return estado.error === "nube" ? faltanTablas() : null;
  } catch (e) { return enCristiano(e); }
}
const faltanTablas = () => (/bilbo_|schema cache|does not exist/i.test(estado.detalle || "")
  ? "Has entrado, pero a tu Supabase le faltan las tablas: pega el SQL (supabase/bilbo.sql) en su SQL Editor" : enCristiano(estado.detalle));
async function entrarConGoogle() {
  await cliente();
  const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
  return error ? enCristiano(error) : null;
}
// Lo apuntado sigue en el móvil: solo se deja de subir.
async function desconectar() {
  if (sb) await sb.auth.signOut({ scope: "local" }).catch(() => {});
  sb = null; uid = null; cfg = null;
  for (const k of Object.values(K)) poner(k, null);
  cambia({ sesion: false, email: null, error: null });
}
function configurar(url, key) { cfg = { url, key }; poner(K.nube, cfg); sb = null; avisar(); }

export const Store = {
  fija, acceso: env.VITE_ACCESO === "google" ? "google" : "email",
  get conNube() { return !!cfg; }, get estado() { return estado; }, get pendientes() { return Object.keys(pendientes()).length; },
  conectar: (a) => { app = a; }, suscribir: (f) => { oyentes.add(f); return () => oyentes.delete(f); },
  iniciar, sincronizar, marcar, subir, ajustesCambiados, entrar, entrarConGoogle, configurar, desconectar,
};
