import type { WebBootstrap } from "./lib/api/bootstrap";
import { hydrateRoot } from "react-dom/client";
import { App } from "./App";

const bootstrap: WebBootstrap = JSON.parse(document.getElementById("showm8-bootstrap")?.textContent ?? '{"enabled":false}');
const root = document.getElementById("root");
if (root) hydrateRoot(root, <App href={window.location.pathname + window.location.search} bootstrap={bootstrap}
      locale={document.documentElement.lang === "tr" ? "tr" : "en"} />);
