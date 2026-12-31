// コンポーネントの状態の土台（lib/state.ts）。React 版と Hono 版は、別々に書いたコード
import { useState } from "#jsx";
import { mount } from "#lib";
import { useControllable, useRiseCount, useValue, useWatch } from "#state";
import { describe, expect, test } from "vitest";

const text = () => document.querySelector("output").textContent;
const press = (name) =>
  [...document.querySelectorAll("button")].find((e) => e.textContent === name).click();

describe("useControllable", () => {
  function Field({ value, onChange }) {
    const [get, set] = useControllable(value, "最初", onChange);
    return (
      <div>
        <output>{get()}</output>
        <button type="button" onClick={() => set("変更")}>
          変更する
        </button>
      </div>
    );
  }

  test("値を渡さなければ自分で持ち、同じ値への変更は通知しない", async () => {
    const calls = [];
    mount(() => <Field onChange={(next) => calls.push(next)} />);
    await expect.poll(text).toBe("最初");
    press("変更する");
    await expect.poll(text).toBe("変更");
    press("変更する");
    expect(calls).toEqual(["変更"]);
  });

  test("値を渡すと、その値に従う", async () => {
    function Parent() {
      const [value, setValue] = useState("渡した値");
      return (
        <div>
          <Field value={value} onChange={setValue} />
          <button type="button" onClick={() => setValue("外から")}>
            外から変える
          </button>
        </div>
      );
    }
    mount(Parent);
    await expect.poll(text).toBe("渡した値");
    press("変更する");
    await expect.poll(text).toBe("変更");
    press("外から変える");
    await expect.poll(text).toBe("外から");
  });

  test("変更を断ると、通知するが値は変わらない", async () => {
    const calls = [];
    function Parent() {
      const [count, setCount] = useState(0);
      const refuse = (next) => {
        calls.push(next);
        setCount(count + 1);
      };
      return (
        <div data-count={count}>
          <Field value="渡した値" onChange={refuse} />
        </div>
      );
    }
    mount(Parent);
    await expect.poll(text).toBe("渡した値");
    press("変更する");
    // 親を描き直したあとも、渡した値のまま
    await expect.poll(() => document.querySelector('[data-count="1"]')).not.toBeNull();
    expect([text(), calls]).toEqual(["渡した値", ["変更"]]);
  });
});

test("useWatch は、値が変わる前と外すときに、前の後始末を呼ぶ", async () => {
  const log = [];
  function Watcher({ value }) {
    useWatch(
      () => value,
      (now) => {
        log.push(`開始 ${now}`);
        return () => log.push(`終了 ${now}`);
      },
    );
    return <output>{value}</output>;
  }
  function Parent() {
    const [value, setValue] = useState("a");
    return (
      <div>
        {value !== "なし" && <Watcher value={value} />}
        {["a", "b", "なし"].map((next) => (
          <button key={next} type="button" onClick={() => setValue(next)}>
            {next}
          </button>
        ))}
      </div>
    );
  }
  mount(Parent);
  await expect.poll(() => log).toEqual(["開始 a"]);
  press("b");
  await expect.poll(() => log).toEqual(["開始 a", "終了 a", "開始 b"]);
  press("なし");
  await expect.poll(() => log).toEqual(["開始 a", "終了 a", "開始 b", "終了 b"]);
});

test("useRiseCount は、開いた回数だけを数える", async () => {
  function Counter() {
    const [isOpen, setOpen] = useValue(false);
    const count = useRiseCount(isOpen);
    return (
      <div>
        <output>{`${isOpen() ? "開" : "閉"} ${count()}`}</output>
        <button type="button" onClick={() => setOpen(!isOpen())}>
          切り替える
        </button>
      </div>
    );
  }
  mount(Counter);
  await expect.poll(text).toBe("閉 0");
  for (const expected of ["開 1", "閉 1", "開 2"]) {
    press("切り替える");
    await expect.poll(text).toBe(expected);
  }
});
