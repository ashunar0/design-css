import { mount } from "./lib-react.js";

// ?part=dialog&scene=Buttons で、parts/dialog.jsx の Buttons を描く
const parts = import.meta.glob("./parts/*.jsx", { query: "?react" });
const query = new URLSearchParams(location.search);
const { markup, scenes } = await parts[`./parts/${query.get("part")}.jsx`]();
const start = () =>
  mount({ ...markup, ...scenes }[query.get("scene")], document.querySelector("#root"));
// server=1 では、サーバーで描いた HTML が入っている。検査が呼ぶまで動かさない
if (query.has("server")) window.start = start;
else start();
