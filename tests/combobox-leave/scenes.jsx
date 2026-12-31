// Combobox から離れる操作を確認する見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Combobox } from "#ui/combobox";

const items = [
  { label: "佐藤", value: "sato", kana: "さとう" },
  { label: "鈴木", value: "suzuki", kana: "すずき" },
];

/** @param refuses 閉じる操作を断る */
const sceneOf = (refuses) => () => {
  const [open, setOpen] = useState(false);
  return (
    <main style={{ display: "flex", height: "40rem" }}>
      <input aria-label="前" />
      <Combobox
        aria-label="担当者"
        items={items}
        keywords={(item) => item.kana}
        defaultValue="sato"
        clearable
        open={open}
        onOpenChange={(details) => (details.open || !refuses) && setOpen(details.open)}
      />
      <input aria-label="次" />
    </main>
  );
};

export const Controlled = sceneOf(false);
export const Refused = sceneOf(true);
