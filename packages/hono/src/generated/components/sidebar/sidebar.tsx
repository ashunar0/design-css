/** @jsxImportSource hono/jsx */
// packages/react/src/components/sidebar/sidebar.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { useId } from "hono/jsx";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { Slot } from "../../lib/slot";
import { read, useAttribute, type MaybeSignal } from "../../../lib/state";

// 見た目は sidebar.css。列の幅とスクロールは AppShell が持つ
type ContentProps = ComponentProps<"nav"> & {
  /** 項目の高さ。sm は、項目が何十個も並ぶ場合に使う */
  size?: "sm" | "md";
};

/** メニュー全体。同じ画面に nav がほかにもある場合は、aria-label で区別する */
function Content({ size, ...props }: ContentProps) {
  return (
    <nav
      aria-label="メインメニュー"
      data-size={size}
      {...props}
      data-scope="sidebar"
      data-part="content"
    />
  );
}

type GroupProps = ComponentProps<"div"> & {
  /** 見出し。一覧の名前にもなる */
  label?: ReactNode;
};

/** 項目のまとまり。中に MenuItem を並べる */
function Group({ label, children, ...props }: GroupProps) {
  const labelId = useId();
  return (
    <div {...props} data-scope="sidebar" data-part="group">
      {label && (
        <h2 id={labelId} data-scope="sidebar" data-part="group-label">
          {label}
        </h2>
      )}
      <ul
        // Safari は、list-style: none の ul を一覧として読み上げない
        role="list"
        aria-labelledby={label ? labelId : undefined}
        data-scope="sidebar"
        data-part="menu"
      >
        {children}
      </ul>
    </div>
  );
}

function MenuItem(props: ComponentProps<"li">) {
  return <li {...props} data-scope="sidebar" data-part="menu-item" />;
}

type MenuButtonProps = ComponentProps<"a"> & {
  /** 現在のページ。ルーターの Link が aria-current を付ける場合は、指定しなくてよい */
  current?: MaybeSignal<boolean | undefined>;
  /** 未読がある。太字にし、読み上げでは「未読あり」と伝える */
  unread?: MaybeSignal<boolean | undefined>;
  /** 子の要素に見た目だけを渡す。ルーターの Link に使う */
  asChild?: boolean;
};

function MenuButton({ current, unread, asChild = false, ...props }: MenuButtonProps) {
  const Comp = asChild ? Slot : "a";
  const ariaCurrent = useAttribute(() => (read(current) ? ("page" as const) : undefined));
  const description = useAttribute(() => (read(unread) ? "未読あり" : undefined));
  const mark = useAttribute(() => (read(unread) ? "" : undefined));
  return (
    <Comp
      // 値がないときは属性ごと渡さない。undefined を渡すと、ルーターの Link が付けた値を消すことがある
      {...(current && { "aria-current": ariaCurrent })}
      {...(unread && { "aria-description": description, "data-unread": mark })}
      {...props}
      data-scope="sidebar"
      data-part="menu-button"
    />
  );
}

/** 項目の名前。長い名前を「…」で省略する */
function MenuLabel(props: ComponentProps<"span">) {
  return <span {...props} data-scope="sidebar" data-part="menu-label" />;
}

export const Sidebar = { Content, Group, MenuItem, MenuButton, MenuLabel };
