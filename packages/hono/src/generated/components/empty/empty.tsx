/** @jsxImportSource hono/jsx */
// packages/react/src/components/empty/empty.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import { Slot } from "../../lib/slot";

// 見た目は empty.css が data-* 属性に当てる。ここは属性を出すだけ
export type EmptyEmphasis = "outline" | "plain";

type RootProps = ComponentProps<"div"> & {
  /** 標準は outline（点線の枠）。Card や Table の中など、すでに枠がある場所では plain にする */
  emphasis?: EmptyEmphasis;
};

/** データがないときの表示。中身は、どれも省略できる */
function Root({ emphasis, ...props }: RootProps) {
  return <div data-emphasis={emphasis} {...props} data-scope="empty" data-part="root" />;
}

/** 丸い面に置くアイコン。飾りなので読み上げない */
function Icon(props: ComponentProps<"div">) {
  return <div aria-hidden="true" {...props} data-scope="empty" data-part="icon" />;
}

type TitleProps = ComponentProps<"h3"> & {
  /** 見出しのレベルを変える場合に、h2 などを子に渡す */
  asChild?: boolean;
};

function Title({ asChild = false, ...props }: TitleProps) {
  const Comp = asChild ? Slot : "h3";
  return <Comp {...props} data-scope="empty" data-part="title" />;
}

function Description(props: ComponentProps<"p">) {
  return <p {...props} data-scope="empty" data-part="description" />;
}

/** ボタンを中央に並べる */
function Actions(props: ComponentProps<"div">) {
  return <div {...props} data-scope="empty" data-part="actions" />;
}

export const Empty = { Root, Icon, Title, Description, Actions };
