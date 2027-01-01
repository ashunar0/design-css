// Textarea の値は、サーバーの HTML では中身の文字になる
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { Texts } from "./scenes";

// Hono は value を属性にするので、JavaScript が動くまで空欄になっていた
test("値をエスケープして中身に書き、先頭の改行は、ブラウザが無視する分を足す", () => {
  const areas = [...toHtml(Texts).matchAll(/<textarea([^>]*)>([^<]*)<\/textarea>/g)];
  const escaped =
    "a &lt; b &amp; c &gt; d &quot;e&quot; &lt;/textarea&gt;&lt;b&gt;f&lt;/b&gt; &amp;lt;";
  const lines = "\n\n\n3 行目";
  // defaultValue、value、Field の順
  expect(areas.map(([, , text]) => text)).toEqual(
    [Array(3).fill(escaped), Array(3).fill(lines), ""].flat(),
  );
  expect(areas.filter(([, attributes]) => attributes.includes("value="))).toEqual([]);
});
