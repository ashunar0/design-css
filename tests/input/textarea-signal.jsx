// Hono 版だけの Textarea の見本。値を signal で渡す。サーバーの HTML から動き始める場合にも使う
/* oxlint-disable react/immutability -- Hono の signal は、value に代入して変える */
import { Field } from "#ui/field";
import { Textarea } from "#ui/textarea";
import { useState } from "hono/jsx";
import { signal } from "hono/jsx/signal";

/** フォームで保存した文章の改行は \r\n になる。先頭の改行は、HTML の解析で 1 つ減る */
export const saved = "\r\n2 行目\r\n<b>&amp;</b>";
export const shown = "\n2 行目\n<b>&amp;</b>";

/** signal と文字列で、変更を受け取る欄と受け取らない欄。「描き直す」は値を変えない */
export function Signals() {
  const text = signal(saved);
  const [plain, setPlain] = useState(saved);
  const [count, setCount] = useState(0);
  const set = (next) => {
    text.value = next;
    setPlain(next);
  };
  return (
    <form data-count={count}>
      <Textarea
        aria-label="signal"
        value={text}
        onInput={(event) => (text.value = event.currentTarget.value)}
      />
      <Field.Root>
        <Field.Textarea aria-label="signal Field" value={text} />
      </Field.Root>
      <Textarea
        aria-label="文字列"
        value={plain}
        onInput={(event) => setPlain(event.currentTarget.value)}
      />
      <Field.Root>
        <Field.Textarea aria-label="文字列 Field" value={plain} />
      </Field.Root>
      <Textarea aria-label="最初の値" defaultValue={saved} onInput={() => {}} />
      <Textarea aria-label="値なし" />
      <button type="button" onClick={() => set("置き換え")}>
        置き換え
      </button>
      <button type="button" onClick={() => setCount(count + 1)}>
        描き直す
      </button>
      <button type="reset">リセット</button>
    </form>
  );
}
