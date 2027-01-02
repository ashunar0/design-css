// Accordion の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Accordion } from "#ui/accordion";
import { classes } from "../html/router-link";

const Items = ({ names = ["A", "B", "C"], disabled }) =>
  names.map((name) => (
    <Accordion.Item key={name} value={name} disabled={disabled === name}>
      <Accordion.ItemTrigger>見出し {name}</Accordion.ItemTrigger>
      <Accordion.ItemContent>
        <p id={`inside-${name}`}>中身 {name}</p>
      </Accordion.ItemContent>
    </Accordion.Item>
  ));

export const Single = () => (
  <Accordion.Root defaultValue={["A"]} {...classes("own")} id="faq">
    <Items disabled="C" />
  </Accordion.Root>
);

export const Multiple = () => (
  <Accordion.Root multiple defaultValue={["A"]}>
    <Items />
  </Accordion.Root>
);

/** 1 つだけ開くのに、2 つ渡す */
export const TooMany = () => (
  <Accordion.Root defaultValue={["B", "A"]}>
    <Items />
  </Accordion.Root>
);

export const Disabled = () => (
  <Accordion.Root disabled>
    <Items />
  </Accordion.Root>
);

/** 使う側が値を持つ。C は開かない */
export const Controlled = () => {
  const [value, setValue] = useState(["A"]);
  const [log, setLog] = useState("");
  return (
    <main>
      <button type="button" onClick={() => setValue(["B"])}>
        B を開く
      </button>
      <Accordion.Root
        value={value}
        onValueChange={(details) => {
          setLog(`${log}[${details.value.join()}]`);
          if (!details.value.includes("C")) setValue(details.value);
        }}
      >
        <Items />
      </Accordion.Root>
      <output>{log}</output>
    </main>
  );
};

export const Nested = () => (
  <Accordion.Root defaultValue={["A"]}>
    <Accordion.Item value="A">
      <Accordion.ItemTrigger>
        <h3>外 A</h3>
      </Accordion.ItemTrigger>
      <Accordion.ItemContent>
        <Accordion.Root>
          <Items names={["X", "Y"]} />
        </Accordion.Root>
      </Accordion.ItemContent>
    </Accordion.Item>
    <Items names={["B"]} />
  </Accordion.Root>
);
