import { createElement } from "hono/jsx";

export const toHtml = (Scene) => String(createElement(Scene, {}));
