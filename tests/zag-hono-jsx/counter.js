// zag-hono-jsx のテストに使う、小さな状態の定義。数を 1 つ持つ
import { createMachine } from "@zag-js/core";

/** 起きたことを、順に log に入れる */
export const createCounter = (log = []) =>
  createMachine({
    props: ({ props }) => ({ step: 1, ...props }),
    initialState: () => "idle",
    context: ({ prop, bindable }) => ({
      count: bindable(() => ({
        defaultValue: prop("defaultCount") ?? 0,
        value: prop("count"),
        onChange: (value) => prop("onCountChange")?.(value),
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
