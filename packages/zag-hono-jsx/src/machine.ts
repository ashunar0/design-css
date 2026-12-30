import type { Machine, MachineSchema, Service } from "@zag-js/core";
import { compact, isFunction } from "@zag-js/utils";
import { VanillaMachine } from "@zag-js/vanilla";
import { computed, effect, signal } from "hono/jsx/signal";
import { afterUpdate, read, useOnce, type MaybeSignal } from "./signal";

// 読むと変化を追うもの。send なども追うと、effect の中でイベントを送ったときに繰り返しになる
const TRACKED = new Set<string>(["state", "context", "prop", "computed", "event"]);

/** Zag.js の部品の設定。中の値は signal でもよい */
type Given<P> = { [K in keyof P]?: MaybeSignal<P[K] | undefined> };

/**
 * Zag.js の部品を動かす。戻り値を connect に渡す。
 * computed の中か部品の本体で connect を呼ぶと、状態の変化を追う。
 * 使う側の signal を読んで props を作る場合は、関数で渡す
 */
export function useMachine<T extends MachineSchema>(
  machine: Machine<T>,
  props: Given<T["props"]> | (() => Given<T["props"]>) = {},
): Service<T> {
  const latest = computed(() => {
    const given = (isFunction(props) ? props() : props) as object;
    const values = Object.entries(given).map(([name, value]) => [name, read(value)]);
    // Zag.js は、書いていない props だけに標準の値を使うので、undefined を取り除く
    return compact(Object.fromEntries(values)) as Partial<T["props"]>;
  });
  const instance = useOnce(() => {
    const { id, ids } = latest.peek() as Record<string, unknown>;
    const getRootNode = () =>
      (latest.peek() as { getRootNode?: () => Node }).getRootNode?.() ?? document;
    // props は withLatestProps が渡す。VanillaMachine は、props を 1 つ読むたびに渡したものを全部コピーして遅いので、
    // 作るときに使う 3 つだけを渡し、そのあとは空にする
    let initial: object = { id, ids, getRootNode };
    const created = new VanillaMachine<T>(
      withLatestProps(machine, () => latest.peek()),
      () => initial as Partial<T["props"]>,
    );
    initial = {};
    return created;
  });
  const changes = signal(0);
  const flags = useOnce(() => ({ isUpdating: false }));

  effect(() => {
    const unsubscribe = instance.subscribe(() => {
      if (!flags.isUpdating) changes.value++;
    });
    // 要素が画面に入ってから始める
    const cancel = afterUpdate(() => instance.start());
    return () => {
      cancel();
      unsubscribe();
      instance.stop();
    };
  });
  // 使う側が値を変えたことを伝える。変わった props は service を読んだ所が見ているので、ここでの通知は数えない
  effect(() => {
    const { id, ids } = latest.value as Record<string, unknown>;
    return afterUpdate(() => {
      Object.assign(instance.scope, { id, ids });
      flags.isUpdating = true;
      instance.updateProps({});
      flags.isUpdating = false;
    });
  });

  return useOnce(() => {
    const track = () => {
      void changes.value;
      void latest.value;
    };
    const names = Object.keys(instance.service) as (keyof Service<T>)[];
    const service = {};
    for (const name of names)
      Object.defineProperty(service, name, {
        enumerable: true,
        get() {
          if (TRACKED.has(name)) track();
          return instance.service[name];
        },
      });
    return service as Service<T>;
  });
}

/** VanillaMachine は、props を 1 つ読むたびに全部の標準の値を作り直すので、変わるまで同じものを使う */
function withLatestProps<T extends MachineSchema>(
  machine: Machine<T>,
  getProps: () => Partial<T["props"]>,
): Machine<T> {
  let given: Partial<T["props"]> | undefined;
  let resolved: T["props"];
  return {
    ...machine,
    props({ scope }) {
      if (given !== getProps()) {
        given = getProps();
        resolved = machine.props?.({ props: given, scope }) ?? given;
      }
      return resolved;
    },
  };
}
