// 使う側が値を持つ入力欄で、変更を断ったときの表示と、カーソルの位置、日本語の変換
import { settle } from "../../lib/check.mjs";

const names = ["Input", "Textarea", "PasswordInput", "Field.Input", "Field.Textarea"];

export default async function ({ engine, group, soon, differs, renders }) {
  const field = (page, name) => page.getByLabel(name, { exact: true });
  /** 文字、カーソルの位置、使う側に渡った内容 */
  const state = (input) =>
    input.evaluate((e) => [
      e.value,
      e.selectionStart,
      e.closest("main > div")?.querySelector("output").innerText,
    ]);
  const place = (input, at) =>
    input.evaluate((e, at) => {
      e.focus();
      e.setSelectionRange(at, at);
    }, at);

  for (const kind of ["", "Direct"])
    for (const name of names) {
      const title = kind ? `${name}（signal）` : name;
      /** 値で渡すと描き直すので、signal で渡したときだけ数える */
      const operate = (page, steps) => (kind ? renders(title, page, steps) : steps());
      await group(`${title} の変更を断る`, `Refused${kind}`, async (page) => {
        const input = field(page, name);
        await operate(page, async () => {
          await place(input, 2);
          await page.keyboard.type("X");
          // 文字を戻すと、カーソルは末尾に移る。React も同じ
          await soon(`${title}: 元の文字に戻る`, () => state(input), [
            "abcd",
            4,
            "受け取った変更: abXcd",
          ]);
          await place(input, 2);
          await page.keyboard.press("Backspace");
          await soon(`${title}: 消しても戻る`, () => state(input), [
            "abcd",
            4,
            "受け取った変更: acd",
          ]);
        });
      });
      await group(`${title} の変更を一部だけ受け取る`, `Limited${kind}`, async (page) => {
        const input = field(page, name);
        await operate(page, async () => {
          await place(input, 2);
          await page.keyboard.type("X");
          await soon(`${title}: 受け取った変更では、カーソルが動かない`, () => state(input), [
            "abXcd",
            3,
            "abXcd",
          ]);
          await page.keyboard.type("Y");
          await soon(`${title}: 上限を超えた分は戻る`, () => state(input), ["abXcd", 5, "abXcd"]);
          await page.keyboard.press("Backspace");
          await page.keyboard.type("Z");
          await soon(`${title}: 続けて入力できる`, () => state(input), ["abXcZ", 5, "abXcZ"]);
        });
      });
    }

  await group("値を書き換える入力欄", "Others", async (page) => {
    const digits = field(page, "数字だけ");
    await place(digits, 1);
    await page.keyboard.type("a");
    await soon("数字でない文字は戻る", () => state(digits), ["12", 2, undefined]);
    const amount = field(page, "数値");
    await amount.focus();
    await page.keyboard.press("End");
    await page.keyboard.type(".05", { delay: 30 });
    await soon("小数の入力の途中で書き直さない", () => amount.inputValue(), "1.05");
  });

  await group("最初の値", "Others", async (page) => {
    for (const name of ["最初の値", "最初のパスワード"]) {
      await field(page, name).focus();
      await page.keyboard.press("End");
      await page.keyboard.type("de");
      await soon(`${name}: 入力した文字が残り、変更も受け取る`, () => state(field(page, name)), [
        "abcde",
        5,
        "abcde",
      ]);
    }
    const both = field(page, "両方で受け取る");
    await both.focus();
    await place(both, 3);
    await page.keyboard.type("d");
    await soon("onInput と onChange の両方に、入力した文字を渡してから戻す", () => state(both), [
      "abc",
      3,
      "abcd abcd",
    ]);
  });

  /** 変換の操作のイベントを、ブラウザごとの順番で送る。確定した文字の input は、Firefox だけ compositionend のあとに届く */
  const compose = (input, value, end = false) =>
    input.evaluate(
      async (e, { value, end, late }) => {
        const send = (Type, type, init) =>
          e.dispatchEvent(new Type(type, { bubbles: true, data: value, ...init }));
        const write = () =>
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set.call(e, value);
        const input = (isComposing) =>
          send(InputEvent, "input", { inputType: "insertCompositionText", isComposing });
        if (!end) send(CompositionEvent, "compositionstart");
        write();
        if (!end || !late) input(true);
        if (!end) return;
        send(CompositionEvent, "compositionend");
        // ブラウザが送るイベントでは、次のイベントまでの間にマイクロタスクが動く
        for (let count = 0; count < 5; count++) await Promise.resolve();
        if (late) input(false);
      },
      { value, end, late: engine === "firefox" },
    );

  for (const [name, scene] of names.flatMap((name) => [
    [name, "Limited"],
    [name, "LimitedDirect"],
  ]))
    await group(`${name} の日本語の変換（イベント、${scene}）`, scene, async (page) => {
      const input = field(page, name);
      const value = async () => (await state(input)).toSpliced(1, 1);
      await compose(input, "abcdあ");
      await soon(`${name}: 変換中の文字を渡す`, value, ["abcdあ", "abcdあ"]);
      await compose(input, "abcdあい");
      await settle(page);
      // React は変換中にも書き直すので、変換が途中で終わる
      await differs(`${name}: 変換が終わるまで書き直さない`, value, {
        react: ["abcdあ", "abcdあ"],
        hono: ["abcdあい", "abcdあ"],
      });
      await compose(input, "abcd亜", true);
      await soon(`${name}: 確定した文字を受け取る`, value, ["abcd亜", "abcd亜"]);
      await compose(input, "abcd亜衣");
      await compose(input, "abcd亜衣", true);
      await compose(input, "abcd亜衣");
      await settle(page);
      await differs(`${name}: 続けて次の変換を始めたときも、書き直さない`, value, {
        react: ["abcd亜", "abcd亜"],
        hono: ["abcd亜衣", "abcd亜"],
      });
      await compose(input, "abcd亜衣", true);
      await soon(`${name}: 断った文字は、確定したあとに戻る`, value, ["abcd亜", "abcd亜"]);
    });

  if (engine === "chromium")
    for (const [name, scene] of names.flatMap((name) => [
      [name, "Limited"],
      [name, "LimitedDirect"],
    ]))
      await group(`${name} の日本語の変換（入力、${scene}）`, scene, async (page) => {
        const input = field(page, name);
        const ime = await page.context().newCDPSession(page);
        const type = (text) =>
          ime.send("Input.imeSetComposition", {
            text,
            selectionStart: text.length,
            selectionEnd: text.length,
          });
        await place(input, 2);
        await type("に");
        await soon(`${name}: 途中に変換中の文字が入る`, () => state(input), [
          "abにcd",
          3,
          "abにcd",
        ]);
        await type("n");
        await type("に");
        await ime.send("Input.insertText", { text: "二" });
        await soon(`${name}: 確定しても、カーソルが動かない`, () => state(input), [
          "ab二cd",
          3,
          "ab二cd",
        ]);
        await type("ほん");
        await settle(page);
        if (name === "Input")
          await differs("変換中の文字を残す", async () => (await state(input))[0], {
            react: "ab二cd",
            hono: "ab二ほんcd",
          });
        await ime.send("Input.insertText", { text: "本" });
        await soon(
          `${name}: 断った文字は、確定したあとに戻る`,
          async () => (await state(input))[0],
          "ab二cd",
        );
      });
}
