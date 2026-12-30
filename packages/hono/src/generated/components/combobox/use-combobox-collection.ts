// packages/react/src/components/combobox/use-combobox-collection.ts から作ったファイル。直接編集しない（pnpm build:hono）
import type { CollectionItem, CollectionOptions } from "@zag-js/combobox";
import { read, type MaybeSignal } from "../../../lib/state";
import { useFilter } from "./use-filter";

type Options<T extends CollectionItem> = Omit<CollectionOptions<T>, "items"> & {
  items: MaybeSignal<CollectionOptions<T>["items"]>;
  /** よみがななど、画面に表示しない文字でも検索できるようにする */
  keywords?: (item: T) => string;
};

/**
 * 手元の一覧を、入力した文字で絞り込む。戻り値をそのまま Combobox.Root に渡す
 *
 *   const users = useComboboxCollection({ items, keywords: (user) => user.kana })
 *   <Combobox.Root {...users}>…{users.collection.items.map(…)}</Combobox.Root>
 *
 * 大文字と小文字、全角と半角、ひらがなとカタカナは区別しない。サーバーで検索するときは使わない
 */
export function useComboboxCollection<T extends CollectionItem>({ items, ...options }: Options<T>) {
  const { collection, ...handlers } = useFilter({
    ...options,
    items: () => read(items),
  });
  return { collection: collection(), ...handlers };
}
