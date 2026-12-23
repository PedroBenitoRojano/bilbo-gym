import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "./bilbo.css";
import "./instalar.js";
import Bilbo from "./Bilbo.jsx";

createRoot(document.getElementById("root")).render(<React.StrictMode><Bilbo /></React.StrictMode>);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {}); // sin él, la app va igual pero no abre sin conexión
}
navigator.storage?.persist?.().catch(() => {});
