import hisui from "../designs/hisui.css?inline";
import kohaku from "../designs/kohaku.css?inline";
import sample from "../designs/sample.css?inline";
import template from "@design-css/styles/design.template.css?inline";

export const designs = {
  template: { label: "雛形", css: template },
  hisui: { label: "hisui", css: hisui },
  kohaku: { label: "kohaku", css: kohaku },
  sample: { label: "サンプル", css: sample },
};
export const themes = { light: "ライト", dark: "ダーク" };

export const pages = { parts: "部品の一覧", invoices: "請求書（見本）" };

export type DesignName = keyof typeof designs;
export type ThemeName = keyof typeof themes;
export type PageName = keyof typeof pages;

const style = document.head.appendChild(document.createElement("style"));

/** デザインの CSS を 1 枚だけ読み込んだ状態にする。前のデザインの CSS は残さない */
export function applyDesign(design: DesignName, theme: ThemeName) {
  style.textContent = designs[design].css;
  document.documentElement.dataset.theme = theme;
}

const pick = <T extends string>(value: string | null, names: object, fallback: T) =>
  value !== null && Object.hasOwn(names, value) ? (value as T) : fallback;

export function readUrl(): { page: PageName; design: DesignName; theme: ThemeName } {
  const params = new URLSearchParams(location.search);
  return {
    page: pick(params.get("page"), pages, "parts"),
    design: pick(params.get("design"), designs, "template"),
    theme: pick(params.get("theme"), themes, "light"),
  };
}

export function writeUrl(page: PageName, design: DesignName, theme: ThemeName) {
  const params = new URLSearchParams(location.search);
  params.set("page", page);
  params.set("design", design);
  params.set("theme", theme);
  history.replaceState(null, "", `?${params}${location.hash}`);
}
