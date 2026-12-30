// packages/react/src/components/combobox/use-filter.ts から作ったファイル。直接編集しない（pnpm build:hono）
import * as combobox from "@zag-js/combobox";
import type { CollectionItem } from "@zag-js/combobox";
import { useComputed, useValue } from "../../../lib/state";

type Options<T extends CollectionItem> = Omit<combobox.CollectionOptions<T>, "items"> & {
  /** 一覧を読む関数 */
  items: () => combobox.CollectionOptions<T>["items"];
  /** よみがななど、画面に表示しない文字でも検索できるようにする */
  keywords?: (item: T) => string;
};

const collator = /* @__PURE__ */ new Intl.Collator("ja", {
  usage: "search",
  sensitivity: "base",
});

/** 大文字と小文字、全角と半角、ひらがなとカタカナを区別せずに、text の中に query があるかを調べる */
function contains(text: string, query: string) {
  const all = text.normalize("NFC");
  const part = query.normalize("NFC");
  for (let start = 0; start + part.length <= all.length; start++)
    if (collator.compare(all.slice(start, start + part.length), part) === 0) return true;
  return false;
}

/** 手元の一覧を、入力した文字で絞り込む。useComboboxCollection と短い書き方で使う */
export function useFilter<T extends CollectionItem>({ keywords, items, ...options }: Options<T>) {
  const [query, setQuery] = useValue("");
  const collection = useComputed(() => {
    const all = combobox.collection<T>({ ...options, items: items() });
    const text = query();
    if (!text) return all;
    return all.filter(
      (label, _, item) =>
        contains(label, text) || (keywords !== undefined && contains(keywords(item), text)),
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
