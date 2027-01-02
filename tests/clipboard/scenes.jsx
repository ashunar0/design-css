// Clipboard の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Clipboard } from "#ui/clipboard";
import { classes } from "../html/router-link";

export const Buttons = () => (
  <div>
    <Clipboard value="EX-1042" label="番号をコピー" {...classes("own")} id="number" />
    <Clipboard value="https://example.com" emphasis="outline" size="sm">
      リンクをコピー
    </Clipboard>
    <Clipboard value="無効" label="無効" disabled />
    <Clipboard value="取り消し" label="取り消し" onClick={(event) => event.preventDefault()} />
  </div>
);

/** 値と、結果の文を変える */
export const Changing = () => {
  const [count, setCount] = useState(1);
  return (
    <div>
      <button type="button" onClick={() => setCount(count + 1)}>
        次へ
      </button>
      <Clipboard
        value={`${count} 件目`}
        timeout={300}
        copiedLabel="クリップボードに保存しました"
        failedLabel="保存できませんでした"
      />
    </div>
  );
};
