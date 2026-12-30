/** @jsxImportSource hono/jsx */
// packages/react/src/components/timeline/timeline.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import type { ComponentProps } from "../../../jsx";
import { read, type MaybeSignal } from "../../../lib/state";

export type TimelineProps = ComponentProps<"ol">;

/** 決まった順番で進む段階と、その進み具合（承認経路など）。表示だけで、操作はない */
function Root(props: TimelineProps) {
  return <ol {...props} data-scope="timeline" data-part="root" />;
}

export type TimelineItemProps = ComponentProps<"li"> & {
  /** 完了 / 進行中 / 差し戻し / 未着手（標準）。丸は読み上げないので、状態は中の文字でも示す */
  state?: MaybeSignal<"done" | "current" | "rejected" | "waiting">;
};

function Item({ state = "waiting", children, ...props }: TimelineItemProps) {
  return (
    <li
      aria-current={computed(() => read(state) === "current" ? "step" : undefined)}
      {...props}
      data-state={state}
      data-scope="timeline"
      data-part="item"
    >
      <span aria-hidden="true" data-scope="timeline" data-part="indicator" />
      <div data-scope="timeline" data-part="body">
        {children}
      </div>
    </li>
  );
}

export const Timeline = /* @__PURE__ */ Object.assign(Root, { Item });
