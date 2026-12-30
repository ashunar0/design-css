// React 用の関数を、部品を使わずに動かすページ。hono.tsx と同じ内容にする
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  useCopy,
  useCurrentHeading,
  useHotkey,
  useLeaveWarning,
  useSubmitGuard,
  useVisible,
} from "@design-css/react/functions";
import { focusFirstInvalid } from "@design-css/react/functions";
import { add, load, save } from "./log";

function Copy() {
  const { state, copy } = useCopy(1000);
  return (
    <section id="copy">
      <button type="button" className="text" onClick={() => copy("文字列")}>
        コピー
      </button>
      <button
        type="button"
        className="late"
        onClick={() =>
          copy(new Promise((resolve) => setTimeout(() => resolve("取得した文字列"), 6000)))
        }
      >
        取得してコピー
      </button>
      <button
        type="button"
        className="error"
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
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input aria-label="欄" />
        <button type="submit">送信</button>
      </form>
      <button
        type="button"
        className="throw"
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
        className="result"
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
      <output>{String(isPending)}</output>
    </section>
  );
}

function Leave() {
  const [isDirty, setIsDirty] = useState(false);
  const allowLeave = useLeaveWarning(isDirty);
  return (
    <section id="leave">
      <input aria-label="編集" onChange={() => setIsDirty(true)} />
      <button
        type="button"
        onClick={async () => {
          await load();
          setIsDirty(false);
          allowLeave();
          location.href = "?moved";
        }}
      >
        保存して移動
      </button>
      <output>{String(isDirty)}</output>
    </section>
  );
}

function Errors() {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const show = () => {
    setErrors(window.errors);
    focusFirstInvalid(formRef.current);
  };
  return (
    <section id="errors">
      <form ref={formRef}>
        {["a", "b"].map((name) => (
          <input key={name} name={name} aria-label={name} aria-invalid={errors.includes(name)} />
        ))}
        {errors.includes("c") && <input name="c" aria-label="c" aria-invalid />}
      </form>
      <button type="button" className="now" onClick={show}>
        すぐに検証
      </button>
      <button type="button" className="later" onClick={() => void load().then(show)}>
        送信して検証
      </button>
    </section>
  );
}

function Hotkey() {
  const [count, setCount] = useState(0);
  useHotkey("mod+k", () => {
    setCount(count + 1);
    add(`mod+k ${count + 1}`);
  });
  useHotkey("mod+shift+k", () => add("mod+shift+k"));
  useHotkey("/", () => add("/"));
  useHotkey("?", () => add("?"));
  return (
    <section id="hotkey">
      <input aria-label="文字の欄" />
      <input type="checkbox" aria-label="チェック" />
      <div contentEditable suppressContentEditableWarning className="editable">
        編集
      </div>
    </section>
  );
}

function Heading() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState("A");
  const current = useCurrentHeading(() => rootRef.current?.querySelectorAll("h3") ?? [], {
    root: rootRef,
    line: 60,
    key: page,
  });
  return (
    <section id="heading">
      <button type="button" onClick={() => setPage("B")}>
        別の内容
      </button>
      <div className="scroll" ref={rootRef} key={page}>
        {[1, 2, 3].map((n) => [
          <h3 key={`h${n}`} id={`${page}${n}`}>
            {page}
            {n}
          </h3>,
          <p key={`p${n}`} />,
        ])}
      </div>
      <output>{current?.id}</output>
    </section>
  );
}

function List() {
  const endRef = useRef<HTMLLIElement>(null);
  const rootRef = useRef<HTMLUListElement>(null);
  const [count, setCount] = useState(2);
  const [state, setState] = useState("idle");
  const next = async () => {
    add(`next ${count}`);
    setState("loading");
    await load().then(
      () => {
        setCount(count + 2);
        setState("idle");
      },
      () => setState("error"),
    );
  };
  useVisible(endRef, state === "idle" && count < 40, next, { root: rootRef, margin: 100 });
  return (
    <section id="list">
      <ul className="scroll list" ref={rootRef}>
        {Array.from({ length: count }, (_, i) => (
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
  const [isShown, setIsShown] = useState(true);
  return (
    <main>
      <button type="button" id="toggle" onClick={() => setIsShown(!isShown)}>
        表示の切り替え
      </button>
      {isShown && (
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
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
