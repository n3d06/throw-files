// Self-hosted fonts (the CSP only allows fonts from this origin). Each file is
// split by unicode-range, so browsers fetch only the subsets a page uses.
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/roboto-mono/500.css";
import { createRoot } from "react-dom/client";
import App from "./App";
import { unregisterServiceWorkers } from "./serviceWorker";

const container = document.getElementById("root");
if (!container) throw new Error("Failed to find the root element");

createRoot(container).render(<App />);

void unregisterServiceWorkers();
