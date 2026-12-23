// Instalar la app: Android y ordenador dejan un botón; en iPhone se hace desde Compartir.
let evento = null;
const oyentes = new Set();
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); evento = e; oyentes.forEach((f) => f()); });
addEventListener("appinstalled", () => { evento = null; oyentes.forEach((f) => f()); });

export const Instalar = {
  get instalada() { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; },
  get conBoton() { return !!evento; },
  get iphone() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); },
  suscribir: (f) => { oyentes.add(f); return () => oyentes.delete(f); },
  async pedir() { if (!evento) return; evento.prompt(); await evento.userChoice; evento = null; oyentes.forEach((f) => f()); },
};
