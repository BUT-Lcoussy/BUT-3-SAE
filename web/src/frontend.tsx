/**
 * This file is the entry point for the React app, it sets up the root
 * element and renders the App component to the DOM.
 *
 * It is included in `src/index.html`.
 */

// import { createRoot } from "react-dom/client";
// import { App } from "./App";

// function start() {
//   const root = createRoot(document.getElementById("root")!);
//   root.render(<App />);
// }

// if (document.readyState === "loading") {
//   document.addEventListener("DOMContentLoaded", start);
// } else {
//   start();
// }


import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AcceesMediateur } from "./pages/acceesMediateur";

async function start() {
  let backendUrl = "http://localhost:6000"; // Valeur par défaut locale

  try {
    // On attend explicitement que le fetch soit fini
    const response = await fetch("./config.json");
    if (response.ok) {
      const config = await response.json();
      if (config.WEBAPP_BACK_URL) {
        backendUrl = config.WEBAPP_BACK_URL;
      }
    }
  } catch (e) {
    console.warn("Config non chargée, utilisation du fallback local");
  }

  const urlParams = new URLSearchParams(window.location.search);
  const shareToken = urlParams.get('t');

  // Seulement maintenant, on lance React avec la bonne URL
  const root = createRoot(document.getElementById("root")!);
  // On passe l'URL en prop pour éviter d'utiliser window globalement
  if (shareToken) {
    // Si on a un token, on lance UNIQUEMENT l'App Client
    root.render(<AcceesMediateur backendUrl={backendUrl} token={shareToken} />);
  } else {
    // Sinon, on lance ton application standard (l'Admin)
    root.render(<App backendUrl={backendUrl} />);
  }
}

// Lancement
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => start());
} else {
  start();
}