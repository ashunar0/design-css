// packages/react/src/components/combobox/use-filter.ts から作ったファイル。直接編集しない（pnpm build:hono）
import * as combobox from "@zag-js/combobox";
import type { CollectionItem } from "@zag-js/combobox";
import { containsText } from "@design-css/core/internal";
import { useComputed, useValue } from "../../../lib/state";

type Options<T extends CollectionItem> = Omit<combobox.CollectionOptions<T>, "items"> & {
  /** 一覧を読む関数 */
  items: () => combobox.CollectionOptions<T>["items"];
  /** よみがななど、画面に表示しない文字でも検索できるようにする */
  keywords?: (item: T) => string;
};

/** 手元の一覧を、入力した文字で絞り込む。useComboboxCollection と短い書き方で使う */
export function useFilter<T extends CollectionItem>({ keywords, items, ...options }: Options<T>) {
  const [query, setQuery] = useValue("");
  const collection = useComputed(() => {
    const all = combobox.collection<T>({ ...options, items: items() });
    const text = query();
    if (!text) return all;
    return all.filter(
      (label, _, item) =>
        containsText(label, text) || (keywords !== undefined && containsText(keywords(item), text)),
    );
  });
  return {
    collection,
    // 選択すると入力欄が項目の名前に変わる。それでは絞り込まない
    onInputValueChange({ inputValue, reason }: combobox.InputValueChangeDetails) {
      if (reason === "input-change" || !inputValue) setQuery(inputValue);
    },
    // 開き直したら全件を表示する。閉じたときにも戻しておかないと、リセットで最初の値の名前を取り出せない
    onOpenChange({ open, reason }: combobox.OpenChangeDetails) {
      if (!open || reason !== "input-change") setQuery("");
    },
  };
}
