import { createElement } from "react";
import { renderToString } from "react-dom/server";

const parts = import.meta.glob("./parts/*.jsx", { query: "?react" });
export const html = async (part) => {
  const { markup } = await parts[`./parts/${part}.jsx`]();
  return Object.fromEntries(
    Object.entries(markup).map(([name, Scene]) => [name, renderToString(createElement(Scene))]),
  );
};
