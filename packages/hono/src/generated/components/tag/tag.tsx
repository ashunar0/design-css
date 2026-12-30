/** @jsxImportSource hono/jsx */
// packages/react/src/components/tag/tag.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { useLayoutEffect, useRef } from "hono/jsx";
import type { ComponentProps, RefObject } from "../../../jsx";
import { pressOnce } from "@design-css/core/internal";

const REMOVE = '[data-scope="tag"][data-part="remove"]';

/** 選択した条件や項目を示す。状態を示すだけのものは Badge を使う */
function Root(props: ComponentProps<"span">) {
  return <span {...props} data-scope="tag" data-part="root" />;
}

/** 値の種類（「ステータス」「取引先」など） */
function Type(props: ComponentProps<"span">) {
  return <span {...props} data-scope="tag" data-part="type" />;
}

type RemoveProps = ComponentProps<"button"> & {
  /** 何を外すのかまで書く（「ステータス「下書き」を外す」など） */
  "aria-label": string;
};

/** 外すボタン。中身がなければ CSS が × を描く */
function Remove({ onKeyDown, ...props }: RemoveProps) {
  return (
    <button
      type="button"
      {...props}
      onKeyDown={pressOnce(onKeyDown)}
      data-scope="tag"
      data-part="remove"
    />
  );
}

type GroupProps = ComponentProps<"div"> & {
  /** 最後の 1 つを外したときに、フォーカスを移す要素。指定しなければ Group 自身 */
  returnFocusTo?: RefObject<HTMLElement | null>;
};

/**
 * 外せる Tag を並べる。外すと、押したボタンがなくなってフォーカスの位置が失われるので、次の Tag に移す
 * （次がなければ前、1 つもなければ returnFocusTo）。名前は aria-label で付ける
 */
function Group({ returnFocusTo, onClickCapture, ...props }: GroupProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pressed = useRef<{ button: Element; index: number } | null>(null);

  useLayoutEffect(() => {
    const root = ref.current!;
    const moveFocus = (unmounting = false) => {
      if (!pressed.current) return;
      const { button, index } = pressed.current;
      // サーバーの返事を待ってから消えることもあるので、消えるまで待つ
      if (button.isConnected && !unmounting) return;
      pressed.current = null;
      const active = document.activeElement;
      // 待っている間に、ほかの場所を操作していたら動かさない
      if (active && active !== document.body && active !== button) return;
      const rest = unmounting ? [] : root.querySelectorAll<HTMLElement>(`${REMOVE}:enabled`);
      const next = rest[Math.min(index, rest.length - 1)];
      (next ?? returnFocusTo?.current ?? root).focus();
    };
    const observer = new MutationObserver(() => moveFocus());
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      moveFocus(true);
    };
  }, [returnFocusTo]);

  return (
    <div
      role="group"
      tabindex={-1}
      {...props}
      ref={ref}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        const button = (event.target as Element).closest(REMOVE);
        if (!button) return;
        const all = [...(event.currentTarget as HTMLElementTagNameMap["div"]).querySelectorAll(REMOVE)];
        pressed.current = { button, index: all.indexOf(button) };
      }}
      data-scope="tag"
      data-part="group"
    />
  );
}

export const Tag = { Root, Type, Remove, Group };
