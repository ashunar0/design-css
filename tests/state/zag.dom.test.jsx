// Zag.js とつなぐ土台（lib/zag.tsx）。React 版と Hono 版は、別々に書いたコード
import { useState } from "#jsx";
import { mount } from "#lib";
import { Part, useMachine } from "#zag";
import { createMachine } from "@zag-js/core";
import { expect, test } from "vitest";

/** 数を 1 つ持ち、押すと増える */
const counter = createMachine({
  initialState: () => "idle",
  context: ({ prop, bindable }) => ({
    count: bindable(() => ({
      defaultValue: 0,
      value: prop("count"),
      onChange: (count) => prop("onCountChange")?.({ count }),
    })),
  }),
  states: { idle: { on: { ADD: { actions: ["add"] } } } },
  implementations: {
    actions: { add: ({ context }) => context.set("count", context.get("count") + 1) },
  },
});
const connect = ({ context, send }, normalize) => ({
  getTriggerProps: () =>
    normalize.button({
      "data-count": context.get("count"),
      onClick: () => send({ type: "ADD" }),
    }),
});
const useCounter = (props) => useMachine(counter, connect, () => props);

const count = () => document.querySelector("[data-count]")?.dataset.count;
const press = (selector = "[data-count]") => document.querySelector(selector).click();

function Counter(props) {
  const api = useCounter(props);
  return (
    <Part as="button" type="button" zag={api().getTriggerProps()}>
      増やす
    </Part>
  );
}

test("値で渡して親を描き直すと、新しい値になる", async () => {
  function Parent() {
    const [value, setValue] = useState(5);
    return (
      <div>
        <Counter count={value} onCountChange={(details) => setValue(details.count)} />
        <button type="button" id="outside" onClick={() => setValue(10)}>
          外から変える
        </button>
      </div>
    );
  }
  mount(Parent);
  await expect.poll(count).toBe("5");
  press();
  await expect.poll(count).toBe("6");
  press("#outside");
  await expect.poll(count).toBe("10");
});

test("変更を断ると、通知するが値は変わらない", async () => {
  const calls = [];
  function Parent() {
    const [renders, setRenders] = useState(0);
    const refuse = (details) => {
      calls.push(details.count);
      setRenders(renders + 1);
    };
    return (
      <div data-renders={renders}>
        <Counter count={5} onCountChange={refuse} />
      </div>
    );
  }
  mount(Parent);
  await expect.poll(count).toBe("5");
  press();
  await expect.poll(() => document.querySelector('[data-renders="1"]')).not.toBeNull();
  expect([count(), calls]).toEqual(["5", [6]]);
});

test("asChild は、子の要素に属性を付け、使う側のイベントを先に呼ぶ", async () => {
  const log = [];
  function Link() {
    const api = useCounter({ onCountChange: () => log.push("Zag.js") });
    return (
      <Part as="button" asChild zag={api().getTriggerProps()} onClick={() => log.push("使う側")}>
        <a href="#a">増やす</a>
      </Part>
    );
  }
  mount(Link);
  await expect.poll(count).toBe("0");
  expect(document.querySelector("[data-count]").localName).toBe("a");
  press();
  await expect.poll(count).toBe("1");
  expect(log).toEqual(["使う側", "Zag.js"]);
});
