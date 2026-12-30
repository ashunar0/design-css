import { render } from "hono/jsx/dom";
import "./app.css";
import { App } from "./app";

render(<App />, document.getElementById("root")!);
