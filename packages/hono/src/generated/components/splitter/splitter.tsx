/** @jsxImportSource hono/jsx */
// packages/react/src/components/splitter/splitter.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import * as splitter from "@zag-js/splitter";
import { createContext, useContext, useRef } from "hono/jsx";
import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from "../../../jsx";
import { splitProps } from "@design-css/core/internal";
import { read, type MaybeSignal } from "../../../lib/state";
import { Part, useMachine, type MachineProps, type PartProps } from "../../../lib/zag";

// 動きは Zag.js、見た目は splitter.css。並べ方と領域の大きさは、Zag.js が style に指定する。
// data-scope と data-part を {...props} の後ろにも書く理由は select.tsx と同じ

type RootContextValue = {
  /** Zag.js の状態を読む */
  api: () => splitter.Api;
  /** Enter で折りたたんでいる境界の id */
  toggling: RefObject<string | null>;
};
const RootContext = createContext<RootContextValue | null>(null);
/** つまみに渡す、境界の設定 */
const TriggerContext = createContext<(() => splitter.ResizeTriggerProps) | null>(null);

function useRoot() {
  const root = useContext(RootContext);
  if (!root) throw new Error("Splitter の部品は Splitter.Root の中に置く");
  return root;
}

const connect = (service: splitter.Service, normalize: Parameters<typeof splitter.connect>[1]) =>
  splitter.connect(service, normalize) as splitter.Api;

type RootProps = Omit<PartProps<"div">, keyof splitter.Props> & MachineProps<splitter.Props>;

/** 高さは親に合わせる。大きさは、数値なら全体に対する割合（%）、文字なら "240px" や "20rem" */
function Root(props: RootProps) {
  const [machineProps, rootProps] = splitProps(
    splitter.splitProps,
    // 値は signal のこともあるので、useMachine が読む
    props as Partial<splitter.Props>,
  );
  const toggling = useRef<string | null>(null);
  const api = useMachine(splitter.machine, connect, () => ({
    ...machineProps,
    onResize(details: splitter.ResizeDetails) {
      machineProps.onResize?.(details);
      // Zag.js は、Enter で折りたたんだときに onResizeEnd を呼ばない
      const resizeTriggerId = toggling.current;
      toggling.current = null;
      if (resizeTriggerId) machineProps.onResizeEnd?.({ size: details.size, resizeTriggerId });
    },
  }));
  return (
    <RootContext.Provider value={{ api, toggling }}>
      <Part
        as="div"
        zag={() => api().getRootProps()}
        {...rootProps}
        data-scope="splitter"
        data-part="root"
      />
    </RootContext.Provider>
  );
}

/** 領域の大きさを読んだり、変えたりする */
function Context({ children }: { children: (api: splitter.Api) => ReactNode }) {
  const { api } = useRoot();
  return children(api());
}

/**
 * 分割した領域。id は、Root の panels に書いた id。
 * 余白とスクロールは、中に置いた要素に付ける。Panel に付けると、大きさがずれ、スクロールできない
 */
function Panel({ id, ...props }: Omit<PartProps<"div">, "id"> & splitter.PanelProps) {
  const { api } = useRoot();
  // 大きさが 0 の領域は、中にキーボードで移れないように、splitter.css で隠す
  const isHidden = () => {
    const index = api()
      .getPanels()
      .findIndex((panel) => panel.id === id);
    return api().getSizes()[index] === 0;
  };
  return (
    <Part
      as="div"
      zag={() => ({ ...api().getPanelProps({ id }), "data-hidden": isHidden() ? "" : undefined })}
      {...props}
      data-scope="splitter"
      data-part="panel"
    />
  );
}

/**
 * 領域の境界。id は、前後の領域の id を : でつなぐ（"side:main"）。
 * Enter で、前の領域を折りたたむ。前が collapsible でなければ、後ろの領域を折りたたむ
 */
function ResizeTrigger({
  id,
  disabled,
  ...props
}: Omit<PartProps<"div">, "id"> & {
  id: splitter.ResizeTriggerProps["id"];
  disabled?: MaybeSignal<boolean | undefined>;
}) {
  const { api, toggling } = useRoot();
  const trigger = () => ({ id, disabled: read(disabled) });
  const zag = () => {
    const { onKeyDown, onPointerDown, ...rest } = api().getResizeTriggerProps(trigger());
    return {
      "aria-label": api().orientation === "vertical" ? "高さを調整" : "幅を調整",
      "aria-disabled": read(disabled) ? "true" : undefined,
      ...rest,
      onPointerDown(event: PointerEvent<HTMLElement>) {
        toggling.current = null;
        onPointerDown(event);
      },
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        toggling.current = null;
        if (event.key !== "Enter") return onKeyDown(event);
        if (event.defaultPrevented || read(disabled)) return;
        event.preventDefault();
        // Zag.js の Enter は、戻すときに元の大きさではなく最小の大きさにする
        const ids = id.split(":");
        const panels = api().getPanels();
        const panel = panels.find((panel) => ids.includes(panel.id) && panel.collapsible);
        if (!panel) return;
        toggling.current = id;
        if (api().isPanelCollapsed(panel.id)) api().expandPanel(panel.id);
        else api().collapsePanel(panel.id);
      },
    };
  };
  return (
    <TriggerContext.Provider value={trigger}>
      <Part as="div" zag={() => zag()} {...props} data-scope="splitter" data-part="resize-trigger" />
    </TriggerContext.Provider>
  );
}

/** ResizeTrigger の中に置くつまみ。マウスでは、乗せている間と、動かしている間だけ表示する */
function ResizeTriggerIndicator(props: PartProps<"div">) {
  const { api } = useRoot();
  const trigger = useContext(TriggerContext);
  if (!trigger)
    throw new Error("Splitter.ResizeTriggerIndicator は Splitter.ResizeTrigger の中に置く");
  return (
    <Part
      as="div"
      zag={() => api().getResizeTriggerIndicator(trigger())}
      {...props}
      data-scope="splitter"
      data-part="resize-trigger-indicator"
    />
  );
}

export const Splitter = {
  Root,
  Context,
  Panel,
  ResizeTrigger,
  ResizeTriggerIndicator,
};
