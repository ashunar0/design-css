// hooks の見本とテスト。React 版と Hono 版は値の持ち方だけが違うので、useValue と read で渡す
import { useRef, useState } from "#jsx";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

/**
 * @param hooks @design-css/〇〇/functions の中身
 * @param useValue 値と、変える関数を返す。値は React では値のまま、Hono では signal
 * @param read 描画に使う値を読む
 */
export function testHooks({ hooks, useValue, read, mount }) {
  const { useCopy, useCurrentHeading, useHotkey, useLeaveWarning, useSubmitGuard, useVisible } =
    hooks;
  /** Scene を表示したり消したりできる画面 */
  const mountToggle = (Scene) =>
    mount(() => {
      const [isShown, setIsShown] = useState(true);
      return (
        <main>
          <button type="button" onClick={() => setIsShown(!isShown)}>
            切り替え
          </button>
          {isShown && <Scene />}
        </main>
      );
    });
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const output = () => document.querySelector("output")?.textContent;
  const hide = async () => {
    await click("切り替え");
    await expect.poll(output).toBeUndefined();
  };
  const show = async () => {
    await click("切り替え");
    await expect.poll(output).toBeDefined();
  };

  test("コピーの表示を戻す。書き込みを待つ間に画面から消えても、次に使える", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    onTestFinished(() => writeText.mockRestore());
    const element = mountToggle(() => {
      const { state, copy } = useCopy(200);
      return (
        <div>
          <button type="button" onClick={() => copy("文字列")}>
            コピー
          </button>
          <output>{state}</output>
        </div>
      );
    });
    // 表示は短い時間で戻るので、変わるたびに記録する
    const states = [];
    const observer = new MutationObserver(() => {
      if (output() !== states.at(-1)) states.push(output());
    });
    observer.observe(element, { subtree: true, childList: true, characterData: true });
    onTestFinished(() => observer.disconnect());

    await click("コピー");
    await expect.poll(() => states).toEqual(["copied", "idle"]);
    const { promise, resolve } = Promise.withResolvers();
    writeText.mockReturnValueOnce(promise);
    await click("コピー");
    await hide();
    resolve();
    await show();
    await click("コピー");
    await expect
      .poll(() => states)
      .toEqual(["copied", "idle", undefined, "idle", "copied", "idle"]);
  });

  test("続けて送信しても 1 回だけ実行する。送信中に画面から消えても、次に使える", async () => {
    let finish;
    const save = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    mountToggle(() => {
      const { isPending, run } = useSubmitGuard();
      return (
        <div>
          <button type="button" onClick={() => void run(save)}>
            送信
          </button>
          <output>{String(read(isPending))}</output>
        </div>
      );
    });
    const state = () => [save.mock.calls.length, output()];
    await click("送信");
    await click("送信");
    await expect.poll(state).toEqual([1, "true"]);
    await hide();
    finish();
    await show();
    await expect.poll(state).toEqual([1, "false"]);
    await click("送信");
    await expect.poll(state).toEqual([2, "true"]);
    finish();
    await expect.poll(state).toEqual([2, "false"]);
  });

  test("変更がある間だけ離脱を警告する。移動の前にすぐ解除でき、画面から消えても解除する", async () => {
    const isWarned = () => !dispatchEvent(new Event("beforeunload", { cancelable: true }));
    let warnedAfterAllow;
    mountToggle(() => {
      const [isDirty, setIsDirty] = useValue(false);
      const allowLeave = useLeaveWarning(isDirty);
      const saveAndLeave = () => {
        allowLeave();
        warnedAfterAllow = isWarned();
      };
      return (
        <div>
          <button type="button" onClick={() => setIsDirty(true)}>
            編集
          </button>
          <button type="button" onClick={() => setIsDirty(false)}>
            元に戻す
          </button>
          <button type="button" onClick={saveAndLeave}>
            保存して移動
          </button>
          <output>{String(read(isDirty))}</output>
        </div>
      );
    });
    expect(isWarned()).toBe(false);
    await click("編集");
    await expect.poll(isWarned).toBe(true);
    await click("元に戻す");
    await expect.poll(isWarned).toBe(false);
    await click("編集");
    await expect.poll(isWarned).toBe(true);
    await click("保存して移動");
    expect(warnedAfterAllow).toBe(false);

    await click("元に戻す");
    await expect.poll(output).toBe("false");
    await click("編集");
    await expect.poll(isWarned).toBe(true);
    await hide();
    await expect.poll(isWarned).toBe(false);
  });

  test("ショートカットは最後に描画した関数を実行し、画面から消えると解除する", async () => {
    const ran = [];
    mountToggle(() => {
      const [count, setCount] = useValue(0);
      const next = read(count) + 1;
      useHotkey("/", () => {
        ran.push(next);
        setCount(next);
      });
      return <output>{next}</output>;
    });
    await click("切り替え");
    await show();
    await userEvent.keyboard("/");
    await expect.poll(output).toBe("2");
    await userEvent.keyboard("/");
    await expect.poll(output).toBe("3");
    await hide();
    await userEvent.keyboard("/");
    await show();
    await userEvent.keyboard("/");
    await expect.poll(output).toBe("2");
    expect(ran).toEqual([1, 2, 1]);
  });

  test("ページの内容が変わると、見出しを探し直す", async () => {
    mount(() => {
      const rootRef = useRef(null);
      const [name, setName] = useValue("A");
      const current = useCurrentHeading(() => rootRef.current?.querySelectorAll("h3") ?? [], {
        root: rootRef,
        line: 60,
        key: name,
      });
      return (
        <div>
          <button type="button" onClick={() => setName("B")}>
            別の内容
          </button>
          <div ref={rootRef} key={read(name)} style={{ height: "300px", overflow: "auto" }}>
            {[1, 2].map((n) => (
              <section key={n} style={{ height: "400px" }}>
                <h3>{`${read(name)}${n}`}</h3>
              </section>
            ))}
          </div>
          <output>{read(current)?.textContent}</output>
        </div>
      );
    });
    await expect.poll(output).toBe("A1");
    await click("別の内容");
    await expect.poll(output).toBe("B1");
    document.querySelector("section").parentElement.scrollTop = 9999;
    await expect.poll(output).toBe("B2");
  });

  test("画面が埋まるまで続きを読み込む。失敗したら止まり、再試行すると続ける", async () => {
    /** 読み込みを始めたときの件数 */
    const loads = [];
    let isFailing = false;
    mount(() => {
      const rootRef = useRef(null);
      const endRef = useRef(null);
      const [count, setCount] = useValue(2);
      const [isWatching, setIsWatching] = useValue(true);
      const [state, setState] = useValue("");
      const length = read(count);
      const load = async () => {
        loads.push(length);
        setIsWatching(false);
        await new Promise((resolve) => setTimeout(resolve, 10));
        if (isFailing) return setState("失敗");
        setState("");
        setCount(length + 2);
        setIsWatching(true);
      };
      useVisible(endRef, isWatching, load, { root: rootRef, margin: 90 });
      return (
        <div>
          <div ref={rootRef} style={{ height: "300px", overflow: "auto" }}>
            <div style={{ height: `${length * 50}px` }} />
            <div ref={endRef} style={{ height: "50px" }} />
          </div>
          <button type="button" onClick={load}>
            再試行
          </button>
          <output>{state}</output>
        </div>
      );
    });
    // 1 件は 50px。8 件になると、見える範囲の 300px と手前の 90px を超える
    await expect.poll(() => loads).toEqual([2, 4, 6]);
    const scroll = document.querySelector("main, div > div > div");
    await expect.poll(() => scroll.scrollHeight).toBe(450);
    isFailing = true;
    scroll.scrollTop = 9999;
    await expect.poll(output).toBe("失敗");
    isFailing = false;
    await click("再試行");
    await expect.poll(() => scroll.scrollHeight).toBe(650);
    expect(loads).toEqual([2, 4, 6, 8, 8, 10]);
  });
}
