import { createElement } from "hono/jsx";
import Island from "./island";

const parts = import.meta.glob("./parts/*.jsx", { query: "?hono" });
export const html = async (part) => {
  const { markup } = await parts[`./parts/${part}.jsx`]();
  return Object.fromEntries(
    Object.entries(markup).map(([name, Scene]) => [name, String(createElement(Scene, {}))]),
  );
};
export const island = () => String(createElement(Island, { name: "議事録" }));
