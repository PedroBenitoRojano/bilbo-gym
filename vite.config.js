import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Al compilar escribe sw.js con la lista de archivos, para que la app abra sin conexión.
function sinConexion() {
  return {
    name: "sin-conexion",
    apply: "build",
    generateBundle(_, salida) {
      const huella = createHash("sha256");
      for (const n of Object.keys(salida).sort()) huella.update(n + (salida[n].code ?? salida[n].source));
      const fijos = readdirSync("public").filter((n) => !n.startsWith("."));
      for (const n of fijos.sort()) huella.update(n).update(readFileSync("public/" + n));
      // las tipografías .woff solo las usan navegadores muy viejos
      const lista = ["./", ...Object.keys(salida).filter((n) => n !== "index.html" && !n.endsWith(".woff")), ...fijos];
      this.emitFile({
        type: "asset", fileName: "sw.js",
        source: readFileSync("src/sw.js", "utf8").replace("__VERSION__", huella.digest("hex").slice(0, 10)).replace("__ARCHIVOS__", JSON.stringify(lista)),
      });
    },
  };
}

export default defineConfig({ base: "./", plugins: [react(), sinConexion()], server: { port: 5192 } });
