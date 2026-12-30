/** @jsxImportSource hono/jsx */
// packages/react/src/components/card/card.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import { Slot } from "../../lib/slot";

// 見た目は card.css が data-* 属性に当てる。ここは属性を出すだけ
type RootProps = ComponentProps<"div"> & {
  /** 影を付けて、背景から浮かせる */
  elevated?: boolean;
};

function Root({ elevated, ...props }: RootProps) {
  return (
    <div data-elevated={elevated ? "" : undefined} {...props} data-scope="card" data-part="root" />
  );
}

/** Title と Description をまとめる */
function Header(props: ComponentProps<"div">) {
  return <div {...props} data-scope="card" data-part="header" />;
}

type TitleProps = ComponentProps<"h3"> & {
  /** 見出しのレベルを変える場合に、h2 などを子に渡す */
  asChild?: boolean;
};

function Title({ asChild = false, ...props }: TitleProps) {
  const Comp = asChild ? Slot : "h3";
  return <Comp {...props} data-scope="card" data-part="title" />;
}

function Description(props: ComponentProps<"p">) {
  return <p {...props} data-scope="card" data-part="description" />;
}

function Body(props: ComponentProps<"div">) {
  return <div {...props} data-scope="card" data-part="body" />;
}

/** ボタンを右に寄せて並べる */
function Footer(props: ComponentProps<"div">) {
  return <div {...props} data-scope="card" data-part="footer" />;
}

export const Card = { Root, Header, Title, Description, Body, Footer };
