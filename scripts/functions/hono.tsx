/** @jsxImportSource hono/jsx/dom */
// Hono 用の関数を、部品を使わずに動かすページ。react.tsx と同じ内容にする
import { useRef } from "hono/jsx";
import { createRoot } from "hono/jsx/dom/client";
import { computed, signal } from "hono/jsx/signal";
import {
  useCopy,
  useCurrentHeading,
  useHotkey,
  useLeaveWarning,
  useSubmitGuard,
  useVisible,
} from "@design-css/hono/functions";
import { focusFirstInvalid } from "@design-css/hono/functions";
import { add, load, save } from "./log";

function Copy() {
  const { state, copy } = useCopy(1000);
  return (
    <section id="copy">
      <button type="button" class="text" onClick={() => copy("文字列")}>
        コピー
      </button>
      <button
        type="button"
        class="late"
        onClick={() =>
          copy(new Promise((resolve) => setTimeout(() => resolve("取得した文字列"), 6000)))
        }
      >
        取得してコピー
      </button>
      <button
        type="button"
        class="error"
        onClick={() => copy(Promise.reject(new Error("取得できない")))}
      >
        取得に失敗
      </button>
      <output>{state}</output>
    </section>
  );
}

function Submit() {
  const { isPending, run } = useSubmitGuard();
  const submit = () => void run(save).catch((error: Error) => add(error.message));
  return (
    <section id="submit">
      <form
        onSubmit={(event: Event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input aria-label="欄" />
        <button type="submit">送信</button>
      </form>
      <button
        type="button"
        class="throw"
        onClick={() =>
          void run(() => {
            throw new Error("同期の例外");
          }).catch((error: Error) => add(error.message))
        }
      >
        例外
      </button>
      <button
        type="button"
        class="result"
        onClick={async () => {
          const results: (boolean | undefined)[] = await Promise.all([
            run(async () => true),
            run(async () => true),
          ]);
          add(results.map(String).join());
        }}
      >
        結果
      </button>
      <output>{computed(() => String(isPending.value))}</output>
    </section>
  );
}

function Leave() {
  const isDirty = signal(false);
  const allowLeave = useLeaveWarning(isDirty);
  return (
    <section id="leave">
      <input
        aria-label="編集"
        onInput={() => {
          isDirty.value = true;
        }}
      />
      <button
        type="button"
        onClick={async () => {
          await load();
          isDirty.value = false;
          allowLeave();
          location.href = "?moved";
        }}
      >
        保存して移動
      </button>
      <output>{computed(() => String(isDirty.value))}</output>
    </section>
  );
}

function Errors() {
  const formRef = useRef<HTMLFormElement>(null);
  const errors = signal<string[]>([]);
  const show = () => {
    errors.value = window.errors;
    focusFirstInvalid(formRef.current);
  };
  // a は属性だけを更新し、b と c は再描画する
  const isInvalid = (name: string) => (errors.value.includes(name) ? "true" : "false");
  const invalidA = computed(() => isInvalid("a"));
  return (
    <section id="errors">
      <form ref={formRef}>
        <input name="a" aria-label="a" aria-invalid={invalidA} />
        <input name="b" aria-label="b" aria-invalid={isInvalid("b")} />
        {errors.value.includes("c") && <input name="c" aria-label="c" aria-invalid="true" />}
      </form>
      <button type="button" class="now" onClick={show}>
        すぐに検証
      </button>
      <button type="button" class="later" onClick={() => void load().then(show)}>
        送信して検証
      </button>
    </section>
  );
}

function Hotkey() {
  const count = signal(0);
  // 再描画したあとも、最後の関数を呼ぶことを確かめる
  const now = count.value;
  useHotkey("mod+k", () => {
    count.value = now + 1;
    add(`mod+k ${now + 1}`);
  });
  useHotkey("mod+shift+k", () => add("mod+shift+k"));
  useHotkey("/", () => add("/"));
  useHotkey("?", () => add("?"));
  return (
    <section id="hotkey">
      <input aria-label="文字の欄" />
      <input type="checkbox" aria-label="チェック" />
      <div contenteditable={true} class="editable">
        編集
      </div>
    </section>
  );
}

function Heading() {
  const rootRef = useRef<HTMLDivElement>(null);
  const page = signal("A");
  const current = useCurrentHeading(() => rootRef.current?.querySelectorAll("h3") ?? [], {
    root: rootRef,
    line: 60,
    key: page,
  });
  const name = page.value;
  return (
    <section id="heading">
      <button
        type="button"
        onClick={() => {
          page.value = "B";
        }}
      >
        別の内容
      </button>
      <div class="scroll" ref={rootRef} key={name}>
        {[1, 2, 3].map((n) => [
          <h3 key={`h${n}`} id={`${name}${n}`}>
            {name}
            {n}
          </h3>,
          <p key={`p${n}`} />,
        ])}
      </div>
      <output>{computed(() => current.value?.id)}</output>
    </section>
  );
}

function List() {
  const endRef = useRef<HTMLLIElement>(null);
  const rootRef = useRef<HTMLUListElement>(null);
  const count = signal(2);
  const state = signal("idle");
  const next = async () => {
    add(`next ${count.peek()}`);
    state.value = "loading";
    await load().then(
      () => {
        count.value += 2;
        state.value = "idle";
      },
      () => {
        state.value = "error";
      },
    );
  };
  useVisible(
    endRef,
    computed(() => state.value === "idle" && count.value < 40),
    next,
    { root: rootRef, margin: 100 },
  );
  return (
    <section id="list">
      <ul class="scroll list" ref={rootRef}>
        {Array.from({ length: count.value }, (_, i) => (
          <li key={i}>{i}</li>
        ))}
        <li ref={endRef}>{state}</li>
      </ul>
      <button type="button" onClick={next}>
        再試行
      </button>
    </section>
  );
}

function App() {
  const isShown = signal(true);
  return (
    <main>
      <button
        type="button"
        id="toggle"
        onClick={() => {
          isShown.value = !isShown.value;
        }}
      >
        表示の切り替え
      </button>
      {isShown.value && (
        <>
          <Copy />
          <Submit />
          <Leave />
          <Errors />
          <Hotkey />
          <Heading />
          <List />
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
