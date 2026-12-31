// zag-hono-jsx の、signal の動きと描き直しの回数。design-css のコンポーネントは使わない
import { mount } from "#lib";
import { computed, effect, signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { useMachine, useSpreadProps } from "../../packages/zag-hono-jsx/src";
import { createCounter } from "./counter";

/** useMachine だけを使うコンポーネントを描き、service と、描いた回数を返す */
function start(machine, props, view = () => <p />) {
  const result = { renders: 0 };
  function Counter() {
    result.renders++;
    result.service = useMachine(machine, props);
    return view(result.service);
  }
  result.root = mount(Counter);
  return result;
}
const text = ({ root }) => root.textContent;
const count = (service) => service.context.get("count");

test("画面に置くと始まり、消すと終わる", async () => {
  const log = [];
  const isShown = signal(true);
  let service;
  const Counter = () => {
    service = useMachine(createCounter(log), {});
    return <p />;
  };
  mount(() => <div>{isShown.value && <Counter />}</div>);
  await expect.poll(() => log).toEqual(["entry", "start"]);
  service.send({ type: "START" });
  await expect.poll(() => log.at(-1)).toBe("busy");
  isShown.value = false;
  await expect.poll(() => log.slice(3)).toEqual(["stop", "not busy", "exit"]);
  service.send({ type: "START" });
  await Promise.resolve();
  expect(log).toHaveLength(6);
});

test("本体で値を読むと、変わったときに描き直す", async () => {
  const counter = start(createCounter(), { defaultCount: 5 }, (service) => <p>{count(service)}</p>);
  expect(text(counter)).toBe("5");
  counter.service.send({ type: "ADD" });
  await expect.poll(() => text(counter)).toBe("6");
  expect(counter.renders).toBe(2);
});

test("computed で値を読むと、描き直さない", async () => {
  const counter = start(createCounter(), {}, (service) => <p>{computed(() => count(service))}</p>);
  counter.service.send({ type: "ADD" });
  counter.service.send({ type: "ADD" });
  await expect.poll(() => text(counter)).toBe("2");
  expect(counter.renders).toBe(1);
});

test("signal で渡した props の変化が伝わる", async () => {
  const log = [];
  const step = signal(1);
  const { service } = start(createCounter(log), { step });
  await expect.poll(() => log).toContain("start");
  step.value = 10;
  await expect.poll(() => log.filter((name) => name.startsWith("step"))).toEqual(["step 10"]);
  service.send({ type: "ADD" });
  await expect.poll(() => count(service)).toBe(10);
});

test("関数で渡した props の変化が伝わる", async () => {
  const base = signal(2);
  const { service } = start(createCounter(), () => ({ step: base.value * 2 }));
  base.value = 3;
  await expect.poll(() => service.prop("step")).toBe(6);
});

test("使う側が持つ値は、使う側が変えるまで変わらない", async () => {
  const value = signal(1);
  const asked = [];
  const props = { count: value, onCountChange: (next) => asked.push(next) };
  const counter = start(createCounter(), props, (service) => (
    <p>{computed(() => count(service))}</p>
  ));
  await expect.poll(() => counter.service.context.get("count")).toBe(1);
  counter.service.send({ type: "ADD" });
  await expect.poll(() => asked).toEqual([2]);
  expect(text(counter)).toBe("1");
  value.value = 7;
  await expect.poll(() => text(counter)).toBe("7");
});

test("undefined を渡した props は、標準の値になる", () => {
  const { service } = start(createCounter(), { step: undefined });
  expect(service.prop("step")).toBe(1);
});

test("effect の中で send しても、effect が繰り返し動かない", async () => {
  const open = signal(false);
  let runs = 0;
  const { service } = start(createCounter(), {}, (service) => {
    effect(() => {
      runs++;
      if (open.value) service.send({ type: "ADD" });
    });
    return <p />;
  });
  await expect.poll(() => runs).toBe(1);
  open.value = true;
  await expect.poll(() => count(service)).toBe(1);
  expect(runs).toBe(2);
});

test("イベントの処理を、描き直さずに差し替える", async () => {
  const log = [];
  const props = signal({ onClick: () => log.push("前") });
  const root = mount(function Button() {
    return <button {...useSpreadProps(() => props.value)} />;
  });
  const button = root.querySelector("button");
  button.click();
  expect(log).toEqual(["前"]);
  window.renderNames = [];
  props.value = { onClick: () => log.push("後") };
  await expect.poll(() => (button.click(), log.at(-1))).toBe("後");
  expect(log.filter((name) => name === "前")).toHaveLength(1);
  expect(window.renderNames).toEqual([]);
});
