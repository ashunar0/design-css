import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// 書体のファイルは、デザインの CSS ではなくページが読み込む（hisui が使う）
import "@fontsource-variable/wix-madefor-text";
import "@design-css/styles/styles.css";
import "./demo.css";
import { App } from "./app";
import { applyDesign, readUrl } from "./design";

const { page, design, theme } = readUrl();
applyDesign(design, theme);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App initialPage={page} initialDesign={design} initialTheme={theme} />
  </StrictMode>,
);
