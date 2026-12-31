import { createElement } from "react";
import { renderToString } from "react-dom/server";

export const toHtml = (Scene) => renderToString(createElement(Scene));
