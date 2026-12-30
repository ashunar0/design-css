/** @jsxImportSource hono/jsx */
// run.mjs がブラウザで開く画面。小さな状態の定義で、useMachine などを 1 つずつ確かめる
import { createMachine } from "@zag-js/core";
import type { Child } from "hono/jsx";
import { render } from "hono/jsx/dom";
import { computed, effect, signal } from "hono/jsx/signal";
import { mergeProps, normalizeProps, useMachine, useSpreadProps } from "zag-hono-jsx";

const wait = () => new Promise((resolve) => setTimeout(resolve, 20));

/** 描画して、画面から外す関数を返す。Hono の render(null) では、前に描画した部品が終了しない */
async function mount(node: Child) {
  const root = document.createElement("div");
  document.body.append(root);
  const isShown = signal(true);
  const Page = () => <>{isShown.value && node}</>;
  render(<Page />, root);
  await wait();
  const unmount = () => {
    isShown.value = false;
    return wait();
  };
  return { root, unmount };
}

const createCounter = (log: string[]) =>
  createMachine<any>({
    props: ({ props }) => ({ step: 1, ...props }),
    initialState: () => "idle",
    context: ({ prop, bindable }) => ({
      count: bindable(() => ({
        defaultValue: prop("defaultCount") ?? 0,
        value: prop("count"),
        onChange: (value: number) => prop("onCountChange")?.(value),
      })),
    }),
    entry: ["onEntry"],
    exit: ["onExit"],
    effects: ["watchAll"],
    watch: ({ track, prop, action }) => track([() => prop("step")], () => action(["onStep"])),
    states: {
      idle: { on: { ADD: { actions: ["add"] }, START: { target: "busy" } } },
      busy: { effects: ["watchBusy"], on: { STOP: { target: "idle" } } },
    },
    implementations: {
      actions: {
        add: ({ context, prop }) => context.set("count", context.get("count") + prop("step")),
        onEntry: () => void log.push("entry"),
        onExit: () => void log.push("exit"),
        onStep: ({ prop }) => void log.push(`step ${prop("step")}`),
      },
      effects: {
        watchAll: () => (log.push("start"), () => void log.push("stop")),
        watchBusy: () => (log.push("busy"), () => void log.push("not busy")),
      },
    },
  });

const cases: Record<string, () => Promise<unknown>> = {
  async 開始と終了() {
    const log: string[] = [];
    const machine = createCounter(log);
    let service: any;
    const App = () => {
      service = useMachine(machine, {});
      return <p />;
    };
    const { unmount } = await mount(<App />);
    service.send({ type: "START" });
    await wait();
    await unmount();
    service.send({ type: "STOP" });
    await wait();
    return log;
  },
  async 本体で読む書き方() {
    const machine = createCounter([]);
    let renders = 0;
    const App = () => {
      renders++;
      const service: any = useMachine(machine, { defaultCount: 5 });
      return (
        <button onClick={() => service.send({ type: "ADD" })}>
          {service.context.get("count")}
        </button>
      );
    };
    const { root } = await mount(<App />);
    const before = root.textContent;
    root.querySelector("button")!.click();
    await wait();
    return [before, root.textContent, renders];
  },
  async computedで読む書き方() {
    const machine = createCounter([]);
    let renders = 0;
    const App = () => {
      renders++;
      const service: any = useMachine(machine, {});
      const count = computed(() => service.context.get("count"));
      return <button onClick={() => service.send({ type: "ADD" })}>{count}</button>;
    };
    const { root } = await mount(<App />);
    root.querySelector("button")!.click();
    root.querySelector("button")!.click();
    await wait();
    return [root.textContent, renders];
  },
  async signalで渡すprops() {
    const log: string[] = [];
    const machine = createCounter(log);
    const step = signal(1);
    const App = () => {
      const service: any = useMachine(machine, { step });
      const count = computed(() => service.context.get("count"));
      return <button onClick={() => service.send({ type: "ADD" })}>{count}</button>;
    };
    const { root } = await mount(<App />);
    step.value = 10;
    await wait();
    root.querySelector("button")!.click();
    await wait();
    return [root.textContent, log.filter((name) => name.startsWith("step"))];
  },
  async 関数で渡すprops() {
    const machine = createCounter([]);
    const base = signal(2);
    let service: any;
    const App = () => {
      service = useMachine(machine, () => ({ step: base.value * 2 }));
      return <p />;
    };
    await mount(<App />);
    base.value = 3;
    await wait();
    return service.prop("step");
  },
  async 使う側が持つ値() {
    const machine = createCounter([]);
    const count = signal(1);
    const asked: number[] = [];
    let service: any;
    const App = () => {
      service = useMachine(machine, { count, onCountChange: (value: number) => asked.push(value) });
      return <p>{computed(() => service.context.get("count"))}</p>;
    };
    const { root } = await mount(<App />);
    service.send({ type: "ADD" });
    await wait();
    const ignored = root.textContent;
    count.value = 7;
    await wait();
    return [asked, ignored, root.textContent];
  },
  async 値がundefinedのprops() {
    const machine = createCounter([]);
    let service: any;
    const App = () => {
      service = useMachine(machine, { step: undefined });
      return <p />;
    };
    await mount(<App />);
    return service.prop("step");
  },
  async effectの中でのsend() {
    const machine = createCounter([]);
    const open = signal(false);
    let runs = 0;
    let service: any;
    const App = () => {
      service = useMachine(machine, {});
      effect(() => {
        runs++;
        if (open.value) service.send({ type: "ADD" });
      });
      return <p />;
    };
    await mount(<App />);
    open.value = true;
    await wait();
    return [service.context.get("count"), runs];
  },
  async 属性の書き換え() {
    const props = signal<object>({
      class: "a b",
      hidden: true,
      title: "前",
      style: { minWidth: 10, opacity: 0.5, color: "red" },
    });
    let renders = 0;
    const App = () => {
      renders++;
      return <p {...useSpreadProps(() => props.value)} />;
    };
    const { root } = await mount(<App />);
    const element = root.querySelector("p")!;
    const first = element.style.cssText;
    // ほかの処理が要素に直接書いたもの
    element.style.setProperty("--x", "5px");
    element.classList.add("other");
    props.value = { class: "b c", hidden: false, style: { minWidth: 20, opacity: 0.5 } };
    await wait();
    const { className, hidden, title, style } = element;
    return [first, className, hidden, title, style.cssText, renders];
  },
  async イベントの差し替え() {
    const log: string[] = [];
    const props = signal<object>({ onClick: () => log.push("前") });
    const App = () => <button {...useSpreadProps(() => props.value)} />;
    const { root } = await mount(<App />);
    root.querySelector("button")!.click();
    props.value = { onClick: () => log.push("後") };
    await wait();
    root.querySelector("button")!.click();
    return log;
  },
  async 変換と合成() {
    const normalized: any = normalizeProps.element({
      tabIndex: 0,
      readOnly: false,
      defaultValue: "x",
      "aria-expanded": false,
      "data-open": "",
    });
    const log: string[] = [];
    const merged: any = mergeProps(
      { class: "a", id: "1", onClick: () => log.push("Zag.js") },
      { class: signal("b"), id: undefined, onClick: () => log.push("使う側") },
    );
    merged.onClick();
    return [JSON.stringify(normalized), merged.class, merged.id, log];
  },
};

Object.assign(window, { cases });
