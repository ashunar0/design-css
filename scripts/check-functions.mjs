// @design-css/react/functions と @design-css/hono/functions を、React と Hono JSX のページで確かめる。ページは scripts/functions/ にある。
//   pnpm check:functions            3 つのブラウザを同時に動かす
//   pnpm check:functions chromium   1 つだけ動かす
import { build } from "vite";
import { check, settle, until } from "./lib/check.mjs";

/** 入口だけを import して 1 つにまとめ、含まれたファイルを調べる */
const bundled = async (entry, external = []) => {
  const id = "virtual:entry";
  const result = await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "entry",
        resolveId: (source) => (source === id ? `\0${id}` : null),
        load: (source) => (source === `\0${id}` ? `export * from "${entry}"` : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      rolldownOptions: { input: id, external, preserveEntrySignatures: "strict" },
    },
  });
  return [result]
    .flat()
    .flatMap(({ output }) => output)
    .flatMap((chunk) => [...Object.keys(chunk.modules ?? {}), ...(chunk.imports ?? [])]);
};
const outside = (files) =>
  files.filter((file) => !file.startsWith("\0") && !file.includes("/src/functions/"));
const contents = {
  本体: outside(await bundled("/packages/core/src/functions/index.ts")),
  React用: outside(await bundled("/packages/react/src/functions/index.ts", [/^react/])),
  Hono用: outside(await bundled("/packages/hono/src/functions/index.ts", [/^hono/])),
};

const core = "/packages/core/src/functions/index.ts";
const ready = "#list";

await check(
  ready,
  async ({ engine, group: run, same, base }) => {
    same("本体に、ほかのファイルが含まれない", contents.本体, []);
    same("React 用は、react だけを読み込む", contents.React用, ["react"]);
    same("Hono 用は、hono だけを読み込む", contents.Hono用, ["hono/jsx/signal"]);

    // Chromium は、自動操作のときだけ、クリップボードの許可がいる
    const permissions =
      engine === "chromium" ? { permissions: ["clipboard-read", "clipboard-write"] } : {};
    // 一覧は、ほかの確認をしている間も読み込むので分ける
    const peek = (page, isList = false) =>
      page.evaluate(
        (value) => window.log.filter((text) => text.startsWith("next") === value),
        isList,
      );
    /** 記録を読み、読んだ分を消す */
    const log = (page, isList = false) =>
      page.evaluate((value) => {
        const matches = (text) => text.startsWith("next") === value;
        const found = window.log.filter(matches);
        window.log = window.log.filter((text) => !matches(text));
        return found;
      }, isList);
    /** 時間が経つことに意味がある場合だけ使う。結果の反映を待つときは、until か settle を使う */
    const wait = (page, ms) => page.waitForTimeout(ms);
    /** Mac か Windows として動かす */
    const as = (page, platform) =>
      page.evaluate(
        (value) => Object.defineProperty(navigator, "platform", { value, configurable: true }),
        platform,
      );

    /** 負荷が高いと、クリックだけで 5 秒以上かかることがある */
    const patient = (test) => (page) => {
      page.setDefaultTimeout(30_000);
      return test(page);
    };
    const tests = [];
    /** ブラウザの負荷を上げるので、ほかの確認が終わってから動かす */
    const loadTests = [];
    /** 同じブラウザの別のページがクリップボードを変えると、WebKit は待っているコピーを拒否する。順番に確かめる */
    const clipboardTests = [];
    for (const library of ["react", "hono"]) {
      const group = (title, test, list = tests) =>
        list.push(() =>
          run(`${library} ${title}`, patient(test), {
            path: `scripts/functions/${library}.html`,
            ...permissions,
          }),
        );
      const text = (page, id) => page.locator(`#${id} output`).innerText();
      /** 表示が変わるまで待ってから返す */
      const shown = (page, id, expected) => until(() => text(page, id), expected);
      const toggle = async (page) => {
        const isShown = await page.locator("#copy").count();
        await page.locator("#toggle").click();
        await page.locator("#copy").waitFor({ state: isShown ? "detached" : "attached" });
        await settle(page);
      };

      group(
        "コピー",
        async (page) => {
          const button = page.locator("#copy .text");
          await button.click();
          same(
            `${library} コピーできたことを表示する`,
            await shown(page, "copy", "copied"),
            "copied",
          );
          if (engine === "chromium")
            same(
              `${library} コピーした文字`,
              await page.evaluate(() => navigator.clipboard.readText()),
              "文字列",
            );
          // 負荷が高いと待ち時間がずれるので、最後に押してから戻るまでの時間を、ページの中で測る
          await page.evaluate(() => {
            document.querySelector("#copy .text").addEventListener("click", () => {
              window.clickedAt = performance.now();
              window.idleAt = undefined;
            });
            const output = document.querySelector("#copy output");
            new MutationObserver(() => {
              if (output.textContent === "idle") window.idleAt ??= performance.now();
            }).observe(output, { subtree: true, childList: true, characterData: true });
          });
          // 1 回目の 1 秒が過ぎる前に、もう一度押す
          await wait(page, 500);
          await button.click();
          const shownFor = await page.waitForFunction(
            () => window.idleAt && window.idleAt - window.clickedAt,
          );
          same(
            `${library} 続けて押すと、最後に押してから 1 秒後に戻す`,
            (await shownFor.jsonValue()) >= 990,
            true,
          );
          await page.locator("#copy .error").click();
          same(`${library} 失敗を表示する`, await shown(page, "copy", "failed"), "failed");
          await button.click();
          await toggle(page);
          // 消えている間に、戻すまでの 1 秒が過ぎるようにする
          await wait(page, 1100);
          await toggle(page);
          await page.evaluate(() =>
            Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
          );
          await button.click();
          same(
            `${library} クリップボードを使えない場合も、失敗にする`,
            await shown(page, "copy", "failed"),
            "failed",
          );
        },
        clipboardTests,
      );

      // 書き込みに時間がかかると、終わる前に、前の表示を戻す時間が来る。書き込みは置き換えて、必要な時間だけ遅らせる
      group(
        "書き込みに時間がかかるコピー",
        async (page) => {
          const changes = await page.evaluate(async () => {
            const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
            const output = document.querySelector("#copy output");
            const waitFor = async (state) => {
              while (output.textContent !== state) await sleep(10);
            };
            const button = document.querySelector("#copy .text");
            let delay = 0;
            navigator.clipboard.writeText = () => sleep(delay);
            for (;;) {
              delay = 0;
              button.click();
              await waitFor("copied");
              await sleep(700);
              // 負荷が高く、押す前に戻ってしまったら、やり直す
              if (output.textContent === "copied") break;
            }
            const changes = [];
            new MutationObserver(() => changes.push(output.textContent)).observe(output, {
              subtree: true,
              childList: true,
              characterData: true,
            });
            delay = 500;
            button.click();
            await sleep(2500);
            return changes;
          });
          same(`${library} 書き込みを待つ間も、表示を戻さない`, changes, ["idle"]);
          // 取得が終わらない場合。前の「コピーしました」が残ると、新しいコピーが済んだと誤解される
          await page.evaluate(() => {
            navigator.clipboard.writeText = async () => {};
            navigator.clipboard.write = () => new Promise(() => {});
          });
          await page.locator("#copy .text").click();
          await shown(page, "copy", "copied");
          await page.locator("#copy .late").click();
          same(
            `${library} 取得を待つ間に、前の表示を戻す`,
            await shown(page, "copy", "idle"),
            "idle",
          );
        },
        clipboardTests,
      );

      group(
        "時間のかかる取得のあとのコピー",
        async (page) => {
          await page.locator("#copy .late").click();
          const result = await page.waitForFunction(
            () => {
              const { innerText } = document.querySelector("#copy output");
              return innerText !== "idle" && innerText;
            },
            null,
            { timeout: 10_000 },
          );
          same(`${library} 6 秒かかってもコピーできる`, await result.jsonValue(), "copied");
          if (engine === "chromium")
            same(
              `${library} 取得した文字`,
              await page.evaluate(() => navigator.clipboard.readText()),
              "取得した文字列",
            );
        },
        clipboardTests,
      );

      group("二重送信", async (page) => {
        const submitTwice = () =>
          page.evaluate(() => {
            const form = document.querySelector("#submit form");
            form.requestSubmit();
            form.requestSubmit();
          });
        const finish = (error) => page.evaluate((message) => window.finish(message), error);
        /** 送信中かどうかの表示が変わるまで待ってから、記録と一緒に返す */
        const result = async (isPending) => {
          const state = await shown(page, "submit", isPending);
          await settle(page);
          return [await log(page), state];
        };
        await submitTwice();
        same(`${library} 続けて送信しても 1 回`, await result("true"), [["save"], "true"]);
        await page.getByLabel("欄", { exact: true }).press("Enter");
        await settle(page);
        same(`${library} 送信中の Enter も受け付けない`, await log(page), []);
        await finish();
        same(`${library} 終わったら戻す`, await shown(page, "submit", "false"), "false");
        await submitTwice();
        await shown(page, "submit", "true");
        await finish("保存できない");
        same(`${library} 失敗を呼んだ側に返し、戻す`, await result("false"), [
          ["save", "保存できない"],
          "false",
        ]);
        await page.locator("#submit .throw").click();
        await until(() => peek(page), ["同期の例外"]);
        same(`${library} 同期の例外でも戻す`, await result("false"), [["同期の例外"], "false"]);
        await page.locator("#submit .result").click();
        await until(async () => (await peek(page)).length, 1);
        same(`${library} 処理の結果を返す。受け付けなかった分は undefined`, await result("false"), [
          ["true,undefined"],
          "false",
        ]);
        await submitTwice();
        same(`${library} 失敗のあとも送信できる`, await log(page), ["save"]);
        // 送信中に画面から消す
        await toggle(page);
        await finish();
        await toggle(page);
        await submitTwice();
        same(`${library} 消えたあとに終わっても、次に使える`, await result("true"), [
          ["save"],
          "true",
        ]);
      });

      group("離脱の警告", async (page) => {
        const dialogs = [];
        page.on("dialog", (dialog) => {
          dialogs.push(dialog.type());
          void dialog.dismiss();
        });
        /** 確認が表示されるか、移動するまで待つ */
        const tryLeave = async () => {
          const settled = Promise.race([
            page.waitForEvent("dialog", { timeout: 10_000 }),
            page.waitForURL("**?left", { timeout: 10_000, waitUntil: "commit" }),
          ]).catch(() => {});
          await page.evaluate(() => void setTimeout(() => (location.href = "?left")));
          await settled;
        };
        const input = page.getByLabel("編集");
        await input.pressSequentially("a");
        await tryLeave();
        same(
          `${library} 変更があれば確認する`,
          [dialogs.splice(0), new URL(page.url()).search.includes("left")],
          [["beforeunload"], false],
        );
        await page.getByRole("button", { name: "保存して移動" }).click();
        await page.waitForURL("**?moved", { timeout: 10_000 }).catch(() => {});
        await page.locator(ready).waitFor();
        same(`${library} 保存した直後の移動では確認しない`, dialogs.splice(0), []);
        await input.click();
        await tryLeave();
        same(
          `${library} 変更がなければ確認しない`,
          [dialogs.splice(0), page.url().includes("left")],
          [[], true],
        );
      });

      for (const load of [false, true])
        group(
          `エラーの欄への移動${load ? "（高負荷）" : ""}`,
          async (page) => {
            // 100ms のうち 80ms は、ほかの処理でブラウザが止まっている状態にする
            if (load)
              await page.evaluate(() =>
                setInterval(() => {
                  const end = performance.now() + 80;
                  while (performance.now() < end);
                }, 100),
              );
            await page.evaluate(() => {
              window.moves = [];
              addEventListener(
                "focusin",
                ({ target }) => target.name && window.moves.push(target.name),
              );
            });
            const submit = async (mode, errors, expected) => {
              await page.evaluate(
                ([selector, names]) => {
                  document.activeElement.blur();
                  window.errors = names;
                  document.querySelector(selector).click();
                },
                [`#errors .${mode}`, errors],
              );
              await until(() => page.evaluate(() => window.moves), expected);
              // 余分に移らないことも調べる。サーバーから返るエラーは 100ms 後に届くので、それより長く待つ
              await settle(page, 300);
              return page.evaluate(() => window.moves.splice(0));
            };
            for (const mode of ["now", "later"]) {
              const name = mode === "now" ? "すぐに返るエラー" : "サーバーから返るエラー";
              same(
                `${library} ${name}`,
                [
                  await submit(mode, ["a", "b"], ["a"]),
                  await submit(mode, ["b"], ["b"]),
                  await submit(mode, ["c"], ["c"]),
                  await submit(mode, ["a"], ["a"]),
                  await submit(mode, [], []),
                ],
                [["a"], ["b"], ["c"], ["a"], []],
              );
            }
          },
          load ? loadTests : tests,
        );

      group("ショートカット", async (page) => {
        await page.evaluate(() => {
          window.prevented = [];
          addEventListener("keydown", (event) => window.prevented.push(event.defaultPrevented));
        });
        const prevented = () => page.evaluate(() => window.prevented.splice(0));
        const pressed = async (keys) => {
          await page.keyboard.press(keys);
          await settle(page);
          return log(page);
        };
        await as(page, "MacIntel");
        same(
          `${library} Mac は ⌘`,
          [await pressed("Meta+k"), await pressed("Meta+k")],
          [["mod+k 1"], ["mod+k 2"]],
        );
        same(
          `${library} Mac の Ctrl では実行しない`,
          [await pressed("Control+k"), await pressed("Meta+Control+k")],
          [[], []],
        );
        same(`${library} Shift を区別する`, await pressed("Meta+Shift+k"), ["mod+shift+k"]);
        await page.getByLabel("文字の欄").focus();
        same(`${library} 入力欄の中でも、mod 付きは実行する`, await pressed("Meta+k"), ["mod+k 3"]);
        same(
          `${library} 入力欄の中では、1 文字のキーは実行しない`,
          [await pressed("/"), await page.getByLabel("文字の欄").inputValue()],
          [[], "/"],
        );
        await page.locator("#hotkey .editable").focus();
        same(`${library} 編集できる要素の中でも、実行しない`, await pressed("/"), []);
        await page.getByLabel("チェック").focus();
        same(
          `${library} チェックボックスでは実行する`,
          [await pressed("/"), await pressed("Shift+?")],
          [["/"], ["?"]],
        );
        await prevented();
        await page.keyboard.down("Meta");
        for (let i = 0; i < 4; i++) await page.keyboard.down("k");
        await page.keyboard.up("k");
        await page.keyboard.up("Meta");
        same(
          `${library} 押し続けても 1 回だけ実行し、ブラウザの動作は止める`,
          [await log(page), await prevented()],
          [["mod+k 4"], [false, true, true, true, true]],
        );

        const send = (init, keyCode = 0) =>
          page.evaluate(
            ([options, code]) => {
              const event = new KeyboardEvent("keydown", {
                bubbles: true,
                cancelable: true,
                ...options,
              });
              if (code) Object.defineProperty(event, "keyCode", { value: code });
              document.activeElement.dispatchEvent(event);
            },
            [init, keyCode],
          );
        await send({ key: "/", isComposing: true });
        await send({ key: "/" }, 229);
        same(`${library} 変換中は実行しない`, await log(page), []);
        await send({ key: "の", code: "KeyK", metaKey: true });
        await settle(page);
        same(`${library} かな入力でも実行する`, await log(page), ["mod+k 5"]);
        await as(page, "Win32");
        same(
          `${library} Windows は Ctrl`,
          [await pressed("Control+k"), await pressed("Meta+k")],
          [["mod+k 6"], []],
        );
        same(`${library} AltGr では実行しない`, await pressed("Control+Alt+k"), []);
        await toggle(page);
        same(`${library} 消えたら解除する`, await pressed("Control+k"), []);
      });

      group("見出し", async (page) => {
        const scroll = async (top, expected) => {
          await page.locator("#heading .scroll").evaluate((e, value) => (e.scrollTop = value), top);
          return shown(page, "heading", expected);
        };
        same(`${library} 最初の見出し`, await shown(page, "heading", "A1"), "A1");
        same(
          `${library} 基準の位置に来たら変える`,
          [await scroll(370, "A2"), await scroll(367, "A1")],
          ["A2", "A1"],
        );
        same(`${library} 下端では、短い最後の見出し`, await scroll(9999, "A3"), "A3");
        await page.getByRole("button", { name: "別の内容" }).click();
        same(
          `${library} 内容が変わったら探し直す`,
          [await shown(page, "heading", "B1"), await scroll(400, "B2")],
          ["B1", "B2"],
        );
      });

      group("続きの読み込み", async (page) => {
        await page.waitForFunction(() => window.log.length >= 3);
        await settle(page, 500);
        const first = await log(page, true);
        same(
          `${library} まだ見えていれば続けて読み込み、埋まったら止まる`,
          [first.slice(0, 3), first.length <= 4],
          [["next 2", "next 4", "next 6"], true],
        );
        const items = () => page.locator("#list li").count();
        await page.evaluate(() => (window.failNext = true));
        const before = await items();
        await page.locator("#list .scroll").evaluate((e) => (e.scrollTop = 9999));
        await until(() => page.locator("#list li").last().innerText(), "error");
        await settle(page, 500);
        same(
          `${library} 失敗したら、繰り返さない`,
          [(await log(page, true)).length, await items()],
          [1, before],
        );
        await page.evaluate(() => (window.failNext = false));
        await page.getByRole("button", { name: "再試行" }).click();
        same(
          `${library} 再試行のあとは続ける`,
          await until(async () => (await peek(page, true)).length > 1, true),
          true,
        );
      });
    }

    const plain = (title, test) =>
      tests.push(() => run(title, patient(test), { path: "scripts/functions/react.html" }));

    plain("保存", async (page) => {
      const result = await page.evaluate(async (path) => {
        const { readStorage, writeStorage } = await import(path);
        const areas = ["local", "session"].map((area) => {
          const empty = readStorage(area, "a");
          const written = [
            writeStorage(area, "a", "1"),
            readStorage(area, "a"),
            writeStorage(area, "a", ""),
            readStorage(area, "a"),
          ];
          writeStorage(area, "a", "前の値");
          const full = [writeStorage(area, "a", "x".repeat(20_000_000)), readStorage(area, "a")];
          return {
            empty,
            written,
            full,
            removed: [writeStorage(area, "a", null), readStorage(area, "a")],
          };
        });
        return areas;
      }, core);
      const expected = {
        empty: null,
        written: [true, "1", true, ""],
        full: [false, "前の値"],
        removed: [true, null],
      };
      same("保存、空の文字、容量を超えた場合、削除", result, [expected, expected]);

      // sandbox の中では、localStorage を参照しただけで例外になる
      const blocked = await page.evaluate(
        ([url]) =>
          new Promise((resolve) => {
            const received = [];
            const done = () => resolve(received);
            setTimeout(done, 10_000);
            addEventListener("message", ({ data }) => received.push(data) === 4 && done());
            const frame = document.createElement("iframe");
            frame.sandbox = "allow-scripts";
            frame.srcdoc = `<script type="module">
        try { localStorage } catch (error) { parent.postMessage(error.name, "*") }
        const { readStorage, writeStorage } = await import("${url}");
        for (const run of [() => readStorage("local", "a"), () => writeStorage("local", "a", "1"), () => writeStorage("session", "a", null)])
          try { parent.postMessage(run(), "*") } catch { parent.postMessage("例外", "*") }
      </script>`;
            document.body.append(frame);
          }),
        [new URL(core, base).href],
      );
      same("保存が禁止された環境", blocked, ["SecurityError", null, false, false]);
    });

    plain("ページ全体の見出し", async (page) => {
      const result = await page.evaluate(async (path) => {
        const { trackHeading } = await import(path);
        /** 見出しが変わらないことを調べる前に、続けて描画されるまで待つ */
        const still = async () => {
          for (let i = 0; i < 5; i++)
            await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 20)));
        };
        /** 見出しが id に変わるまで待つ */
        const reach = async (seen, id) => {
          for (
            const end = performance.now() + 15_000;
            seen.at(-1) !== id && performance.now() < end;
          )
            await new Promise((resolve) => setTimeout(resolve, 20));
        };
        const make = async (heights) => {
          document.body.innerHTML = heights
            .map(
              (height, i) =>
                `<h2 id="h${i}" style="margin:0;height:20px">h${i}</h2><div style="height:${height}px"></div>`,
            )
            .join("");
          scrollTo(0, 0);
          const seen = [];
          const stop = trackHeading([...document.querySelectorAll("h2")], (heading) =>
            seen.push(heading.id),
          );
          if (heights.length > 0) await reach(seen, "h0");
          await still();
          return { seen, stop };
        };
        const short = await make([150, 150, 150]);
        short.stop();
        const long = await make([1000, 1000, 10]);
        document.querySelector("#h1").scrollIntoView();
        await reach(long.seen, "h1");
        scrollTo(0, 99999);
        await reach(long.seen, "h2");
        scrollTo(0, 0);
        await reach(long.seen, "h0");
        document.querySelector("#h0 + div").style.height = "30px";
        await reach(long.seen, "h1");
        long.stop();
        scrollTo(0, 99999);
        await still();
        const none = await make([]);
        none.stop();
        return [short.seen, long.seen, none.seen];
      }, core);
      same("スクロールしない画面、移動、下端、高さの変化、解除、見出しなし", result, [
        ["h0"],
        ["h0", "h1", "h2", "h0", "h1"],
        [],
      ]);
    });

    plain("変換中の判定と、読み込む場所", async (page) => {
      const result = await page.evaluate(async (path) => {
        const { focusFirstInvalid, isComposing } = await import(path);
        const other = await import("/packages/react/src/functions/index.ts");
        const key = (isComposingNow, keyCode) =>
          Object.defineProperty(
            new KeyboardEvent("keydown", { key: "Enter", isComposing: isComposingNow }),
            "keyCode",
            { value: keyCode },
          );
        const events = [key(false, 13), key(true, 13), key(false, 229)];
        return [
          events.map((event) => isComposing(event)),
          events.map((event) => isComposing({ nativeEvent: event, keyCode: event.keyCode })),
          other.focusFirstInvalid === focusFirstInvalid,
        ];
      }, core);
      same(
        "ブラウザと React のイベントで判定でき、@design-css/react/functions の focusFirstInvalid も同じ関数",
        result,
        [[false, true, true], [false, true, true], true],
      );
    });

    plain("ショートカットの書き間違い", async (page) => {
      const errors = await page.evaluate(async (path) => {
        const { onHotkey } = await import(path);
        return ["ctrl+k", "mod+", ""].map((keys) => {
          try {
            onHotkey(keys, () => {});
            return "ok";
          } catch {
            return "error";
          }
        });
      }, core);
      same("使えない書き方は例外にする", errors, ["error", "error", "error"]);
    });

    tests.push(async () => {
      for (const test of clipboardTests) await test();
    });
    // 一度に開くページを減らす。全部を同時に開くと、ほかの check:* と並べたときに時間切れになる
    const next = async () => {
      for (let test = tests.shift(); test; test = tests.shift()) await test();
    };
    // クリップボードの確認は待ち時間が長いので、最初に始める
    tests.unshift(tests.pop());
    await Promise.all(Array.from({ length: 6 }, next));
    await Promise.all(loadTests.map((test) => test()));
  },
  {
    configFile: false,
    // ほかの check:* と設定が違うので、同じフォルダを使うと、同時に動かしたときに互いのファイルを作り直す
    cacheDir: "node_modules/.vite-functions",
    server: { port: 0, cors: true },
    // 途中で依存を見つけると、ページが読み込み直される
    optimizeDeps: {
      entries: ["scripts/functions/*.html"],
      include: [
        "react",
        "react-dom/client",
        "react/jsx-dev-runtime",
        "hono/jsx",
        "hono/jsx/dom/client",
        "hono/jsx/dom/jsx-dev-runtime",
        "hono/jsx/dom/jsx-runtime",
        "hono/jsx/signal",
      ],
    },
  },
);
