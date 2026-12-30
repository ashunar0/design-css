/** @jsxImportSource hono/jsx */
// packages/react/src/components/alert/alert.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps, ReactNode } from "../../../jsx";
import type { MaybeSignal } from "../../../lib/state";
import type { emphases } from "@design-css/core/internal";

// 見た目は alert.css が data-* 属性に当てる。ここは属性を出すだけ
type DivProps = ComponentProps<"div">;

export type AlertTone = "neutral" | "accent" | "success" | "danger" | "warning" | "info";
/** 指定しなければ、デザインの --ui-alert-emphasis の種類になる */
export type AlertEmphasis = (typeof emphases.alert)[number];

type RootProps = DivProps & {
  tone?: MaybeSignal<AlertTone | undefined>;
  emphasis?: AlertEmphasis;
};

// role は付けない。読み上げが必要かは、tone ではなく、あとから表示するかどうかで決まる。使う側が付ける
function Root({ tone, emphasis, ...props }: RootProps) {
  return (
    <div data-tone={tone} data-emphasis={emphasis} {...props} data-scope="alert" data-part="root" />
  );
}

// 中身を空にすると、alert.css が tone に合った絵柄を描く
function Icon(props: ComponentProps<"span">) {
  return <span {...props} data-scope="alert" data-part="icon" />;
}

function Title(props: DivProps) {
  return <div {...props} data-scope="alert" data-part="title" />;
}

function Description(props: DivProps) {
  return <div {...props} data-scope="alert" data-part="description" />;
}

type ListProps = Omit<ComponentProps<"ol">, "ref"> & {
  ref?: ComponentProps<"ul">["ref"];
  as?: "ul" | "ol";
};

/** Description の中に置く箇条書き。中には <li> をそのまま書く */
function List({ as: Tag = "ul", ...props }: ListProps) {
  return <Tag {...(props as object)} data-scope="alert" data-part="list" />;
}

function Actions(props: DivProps) {
  return <div {...props} data-scope="alert" data-part="actions" />;
}

export type AlertProps = Omit<RootProps, "title"> & {
  /** 見出し */
  title?: ReactNode;
  /** 本文。箇条書きは Alert.List で書く */
  children?: ReactNode;
  /** 文の下に置くボタン */
  actions?: ReactNode;
  /** false にすると、アイコンを付けない */
  icon?: boolean;
};

/** 標準の形の Alert。並べ方やアイコンを変える場合は、Alert.Root から組み立てる */
function StandardAlert({ title, children, actions, icon = true, ...props }: AlertProps) {
  return (
    <Root {...props}>
      {icon && <Icon />}
      {title && <Title>{title}</Title>}
      {children && <Description>{children}</Description>}
      {actions && <Actions>{actions}</Actions>}
    </Root>
  );
}

export const Alert = /* @__PURE__ */ Object.assign(StandardAlert, {
  Root,
  Icon,
  Title,
  Description,
  List,
  Actions,
});
