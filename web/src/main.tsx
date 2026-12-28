import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import TvApp from "./tv/TvApp";
import { initAppearance } from "./lib/settings";

const isTv = window.location.pathname.startsWith("/tv");
if (!isTv) initAppearance();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isTv ? <TvApp /> : <App />}
  </StrictMode>,
);
