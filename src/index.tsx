// Polices embarquées localement (aucun appel à Internet).
import "@fontsource/lato/400.css";
import "@fontsource/lato/400-italic.css";
import "@fontsource/lato/700.css";
import "@fontsource/lato/700-italic.css";
import "@fontsource/roboto-condensed/400.css";
import "@fontsource/roboto-condensed/500.css";
import "@fontsource/roboto-condensed/700.css";
import { Provider } from "mobx-react";
import { configure } from "mobx";
import React from "react";
import { createRoot } from "react-dom/client";
import { AppComponent } from "./components/app";
import { ThemeProvider } from "@mui/material/styles";
import { createStores } from "./models/stores";
import { EffetsStore, initEffets } from "./geloux/effets";
import { initEnDirect } from "./geloux/en-direct/appliquer";
import { initInteractiveState } from "./interactive-state";
import hurricanesTheme from "./material-ui-theme";

// Disable mobx strict mode. Make v6 compatible with v4/v5 that was not enforcing strict mode by default.
configure({ enforceActions: "never", safeDescriptors: false });

// window.effets est typé : la console du navigateur peut piloter la démo (ex. window.effets.orageSec()).
declare global {
  interface Window { effets: EffetsStore }
}

const stores = createStores();
// Effets de la démo Geloux (orage sec, pare-feux...), accessibles aussi depuis la console : window.effets
window.effets = initEffets(stores.simulation);
if (stores.simulation.config.modeGeloux) initEnDirect(window.effets);
initInteractiveState(stores);

const container = document.getElementById("app");

if (container) {
  const root = createRoot(container);
  root.render(
    <Provider stores={stores}>
      <ThemeProvider theme={hurricanesTheme}>
        <AppComponent />
      </ThemeProvider>
    </Provider>
  );
}
