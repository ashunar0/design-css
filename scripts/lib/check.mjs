// 確認画面の操作を、3 つのブラウザで確かめるときの共通の処理
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "vite";

const engines = { chromium, firefox, webkit };

/**
 * 操作の結果が画面に反映されるまで待つ。DOM・スクロール・アニメーションの変化が ms の間なければ、終わったとみなす。
 * page.waitForTimeout は画面の外で時間を数えるので、負荷が高いと、反映される前に調べてしまう
 */
export const settle = (page, ms = 120) =>
  page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const limit = performance.now() + 3000;
        let last = performance.now();
        let frames = 0;
        const touch = () => {
          last = performance.now();
        };
        const observer = new MutationObserver(touch);
        observer.observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
        document.addEventListener("scroll", touch, true);
        const step = () => {
          // 終わりのないアニメーション（処理中の表示など）は待たない
          const moving = document
            .getAnimations()
            .some(
              (e) =>
                e.playState === "running" && Number.isFinite(e.effect?.getComputedTiming().endTime),
            );
          if (moving) touch();
          const now = performance.now();
          // ページが重いと、最初のフレームがもう ms より遅い。Zag.js が次のフレームで行う処理を待つ
          if ((now - last < ms || ++frames < 3) && now < limit) return requestAnimationFrame(step);
          observer.disconnect();
          document.removeEventListener("scroll", touch, true);
          resolve();
        };
        requestAnimationFrame(step);
      }),
    ms,
  );

/**
 * read の結果が expected と同じになるまで待ち、最後に読んだ値を返す。same に渡して使う。
 * settle は「変化が止まるまで」なので、変化が始まる前に終わることがある。変わるとわかっている値には、こちらを使う
 */
export const until = async (read, expected, limit = 15_000) => {
  const end = Date.now() + limit;
  for (;;) {
    const value = await read();
    if (JSON.stringify(value) === JSON.stringify(expected) || Date.now() > end) return value;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
};

/**
 * キーを押したままにして、isDone が true になるまで待つ。キーでのスクロールに使う。
 * 押してすぐ離すと、負荷が高いときは、動き始める前にスクロールが止まる。
 * WebKit は、素の HTML でも、最初の何回かの → では動かないことがあるので、押し直す
 */
export const holdUntil = async (page, key, isDone) => {
  for (let count = 0; count < 8 && !(await isDone()); count++) {
    await page.keyboard.down(key);
    await until(isDone, true, 2_000);
    await page.keyboard.up(key);
  }
  return isDone();
};

/**
 * 次のフレームを ms だけ遅らせる。0 で元に戻す。負荷が高いときと同じく、Zag.js が次のフレームで行う処理の前に、次の操作が届く。
 * 取り消しも一緒に置き換える。置き換えないと、閉じた一覧のための処理があとから動き、実際には起きない状態になる
 */
export const slowFrames = (page, ms) =>
  page.evaluate((ms) => {
    window.originalFrames ??= [
      window.requestAnimationFrame.bind(window),
      window.cancelAnimationFrame.bind(window),
    ];
    const [request, cancel] = window.originalFrames;
    if (!ms)
      return void ([window.requestAnimationFrame, window.cancelAnimationFrame] = [
        request,
        window.cancelSlowFrame ?? cancel,
      ]);
    const frames = new Map();
    window.requestAnimationFrame = (run) => {
      const id = -setTimeout(() => {
        frames.set(
          id,
          request((time) => {
            frames.delete(id);
            run(time);
          }),
        );
      }, ms);
      return id;
    };
    // 元に戻したあとも、遅らせている間に予約したものを取り消せるようにする
    window.cancelAnimationFrame = window.cancelSlowFrame = (id) => {
      if (id >= 0) return cancel(id);
      clearTimeout(-id);
      if (frames.has(id)) cancel(frames.get(id));
    };
  }, ms);

/** 変換を確定する Enter を、Safari と同じ形（isComposing が false で keyCode が 229）で送る */
export const pressComposingEnter = async (input) => {
  await input.evaluate((e) => {
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    Object.defineProperty(event, "keyCode", { value: 229 });
    e.dispatchEvent(event);
  });
  await settle(input.page());
};

/**
 * コマンドの引数でブラウザを指定できる。指定がなければ 3 つを同時に動かす
 * @param ready 読み込みが済んだことを示す要素
 * @param run ({ engine, group, same, base }) => Promise。group の中で same(名前, 実際, 期待) を呼ぶ
 * @param config 確認画面とは別のページを使うときの、Vite の設定
 */
export async function check(ready, run, config = {}) {
  const names = process.argv.slice(2).filter((name) => !name.startsWith("--"));
  const server = await createServer({ server: { port: 0 }, logLevel: "error", ...config });
  await server.listen();
  const base = server.resolvedUrls.local[0];
  let failed = 0;

  const start = async (engine) => {
    const browser = await engines[engine].launch();
    const results = [];
    const same = (title, actual, expected) => {
      const ok = JSON.stringify(actual) === JSON.stringify(expected);
      if (!ok) failed++;
      results.push(
        `${ok ? "  ok " : "  NG "} ${title}${ok ? "" : `\n       期待: ${JSON.stringify(expected)}\n       実際: ${JSON.stringify(actual)}`}`,
      );
    };

    // 1 つのまとまりごとに新しいページで始める。まとまりの中の失敗は、ほかに影響しない
    const group = async (title, test, options = {}) => {
      // query で別の画面を開くときは、読み込みが済んだことを示す要素を ready で渡す。
      // now を渡すと、ページの Date をその時刻から始める。page.clock はタイマーの動きも変わるので使わない
      const {
        path = "",
        query = "design=hisui&theme=light",
        now,
        ready: target = ready,
        ...context
      } = options;
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...context });
      page.setDefaultTimeout(5000);
      if (now)
        await page.addInitScript((start) => {
          const RealDate = Date;
          const offset = start - RealDate.now();
          globalThis.Date = class extends RealDate {
            constructor(...values) {
              super(...(values.length ? values : [RealDate.now() + offset]));
            }
            static now() {
              return RealDate.now() + offset;
            }
          };
        }, Date.parse(now));
      const problems = [];
      page.on("pageerror", (error) => problems.push(`${error}`));
      page.on("console", (message) => {
        if (!["error", "warning"].includes(message.type())) return;
        // Firefox が、同じ場所を何度も開くと出す警告。ページの問題ではない
        if (message.text().includes("bounce tracker")) return;
        problems.push(message.text());
      });
      // 負荷が高いと、Firefox は最初のページの読み込みに 30 秒以上かかることがある。延ばすのは読み込みだけ
      const load = async () => {
        await page.goto(`${base}${path}?${query}`, { timeout: 90_000 });
        await page.locator(target).waitFor({ timeout: 90_000 });
      };
      // 読み込みの途中で PC のネットワークの状態が変わると、Chromium は通信を打ち切る。部品とは関係がないので、
      // このエラーのときだけ、1 回だけ読み込み直す
      let failure;
      const isInterrupted = () =>
        [...problems, `${failure}`].some((problem) => problem.includes("ERR_NETWORK_CHANGED"));
      try {
        const loading = load().then(
          () => true,
          (error) => (failure = error),
        );
        while (
          !isInterrupted() &&
          !(await Promise.race([loading, new Promise((resolve) => setTimeout(resolve, 50))]))
        );
        if (isInterrupted()) {
          results.push(`  -- ${title}: ネットワークの状態が変わったので、読み込み直した`);
          await page.goto("about:blank");
          problems.length = 0;
          await load();
        } else if (failure) throw failure;
        await test(page);
      } catch (error) {
        problems.push(`${error}`.split("\n").slice(0, 4).join(" "));
      }
      same(`${title}: エラーがない`, problems, []);
      await page.close();
    };

    await run({ engine, group, same, base });
    await browser.close();
    console.log(`${engine}\n${results.join("\n")}`);
  };

  await Promise.all((names.length ? names : Object.keys(engines)).map(start));
  await server.close();
  console.log(failed ? `${failed} 件の問題があります` : "すべて確認できました");
  process.exit(failed ? 1 : 0);
}
