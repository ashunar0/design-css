/** @jsxImportSource hono/jsx */
import { render } from "hono/jsx/dom";
import { signal } from "hono/jsx/signal";
import { Select } from "./select";

const city = signal<string[]>([]);

render(
  <>
    <Select
      label="都市"
      items={["東京", "大阪", "福岡"]}
      value={city}
      onValueChange={(value) => (city.value = value)}
    />
    <p>
      値: <output>{city}</output>
    </p>
    <button id="outside" onClick={() => (city.value = ["福岡"])}>
      福岡にする
    </button>
  </>,
  document.getElementById("root")!,
);
