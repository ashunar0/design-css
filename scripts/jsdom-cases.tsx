// check-jsdom.mjs が jsdom に描画する画面。確認画面の見本を、そのまま 1 つずつ使う
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../demo/app";
import { Toaster, toaster } from "@design-css/react";

export const cases: Record<string, ReactNode> = {
  Toaster: <Toaster />,
  確認画面の全体: <App initialPage="parts" initialDesign="template" initialTheme="light" />,
  見本の画面: <App initialPage="invoices" initialDesign="template" initialTheme="light" />,
};
const sections = import.meta.glob<Record<string, () => ReactNode>>("../demo/sections/*.tsx", {
  eager: true,
});
for (const module of Object.values(sections))
  for (const [name, Section] of Object.entries(module))
    if (name.endsWith("Section")) cases[name] = <Section />;

export { createRoot, toaster };
