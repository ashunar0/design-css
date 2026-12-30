/** @jsxImportSource hono/jsx */
// packages/react/src/components/description-list/description-list.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps, ReactNode } from "../../../jsx";

export type DescriptionListProps = ComponentProps<"dl">;

/** 項目名と値の一覧（申請の詳細など）。中には Item を並べる */
function Root(props: DescriptionListProps) {
  return <dl {...props} data-scope="description-list" data-part="root" />;
}

export type DescriptionListItemProps = ComponentProps<"div"> & {
  /** 項目名。children が値になる */
  term: ReactNode;
  /** 項目名の縦の位置。標準は、値の 1 行目の文字とそろえる。値がアイコンや Avatar で始まる 1 行の場合は center */
  align?: "baseline" | "center";
};

function Item({ term, align, children, ...props }: DescriptionListItemProps) {
  return (
    <div {...props} data-align={align} data-scope="description-list" data-part="item">
      <dt data-scope="description-list" data-part="term">
        {term}
      </dt>
      <dd data-scope="description-list" data-part="details">
        {children}
      </dd>
    </div>
  );
}

export const DescriptionList = /* @__PURE__ */ Object.assign(Root, { Item });
