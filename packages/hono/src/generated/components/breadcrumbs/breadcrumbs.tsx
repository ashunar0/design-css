/** @jsxImportSource hono/jsx */
// packages/react/src/components/breadcrumbs/breadcrumbs.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import { Slot } from "../../lib/slot";

export type BreadcrumbsProps = ComponentProps<"nav">;

/** 現在のページまでの階層。中には Item を並べる。区切りの矢印は breadcrumbs.css が描く */
function Root({ children, ...props }: BreadcrumbsProps) {
  return (
    <nav aria-label="現在の位置" {...props} data-scope="breadcrumb" data-part="root">
      <ol data-scope="breadcrumb" data-part="list">
        {children}
      </ol>
    </nav>
  );
}

export type BreadcrumbsItemProps = ComponentProps<"li"> & {
  /** リンク先。ルーターの Link を使う場合は渡さず、中に Breadcrumbs.Link を置く */
  href?: string;
  /** 現在のページ。リンクにしない */
  current?: boolean;
};

function Item({ href, current, children, ...props }: BreadcrumbsItemProps) {
  return (
    <li {...props} data-scope="breadcrumb" data-part="item">
      {current ? (
        <span aria-current="page" data-scope="breadcrumb" data-part="current-link">
          {children}
        </span>
      ) : href === undefined ? (
        children
      ) : (
        <Link href={href}>{children}</Link>
      )}
    </li>
  );
}

export type BreadcrumbsLinkProps = ComponentProps<"a"> & {
  /** 子の要素に見た目だけを渡す。ルーターの Link に使う */
  asChild?: boolean;
};

function Link({ asChild = false, ...props }: BreadcrumbsLinkProps) {
  const Comp = asChild ? Slot : "a";
  return <Comp {...props} data-scope="breadcrumb" data-part="link" />;
}

export const Breadcrumbs = /* @__PURE__ */ Object.assign(Root, { Item, Link });
