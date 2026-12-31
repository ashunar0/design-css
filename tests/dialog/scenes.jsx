// Dialog の見本。React 版と Hono 版の両方で使う
import { useRef, useState } from "#jsx";
import { Button } from "#ui/button";
import { Dialog } from "#ui/dialog";
import { Input } from "#ui/input";

/** 開くと入力欄にフォーカスが移り、閉じると中身を消す */
export function Comment() {
  const inputRef = useRef(null);
  return (
    <Dialog.Root initialFocusTo={inputRef} unmountOnExit>
      <Dialog.Trigger asChild>
        <Button>コメントを追加</Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.CloseButton />
        <Dialog.Title>コメント</Dialog.Title>
        <Input ref={inputRef} aria-label="内容" />
      </Dialog.Content>
    </Dialog.Root>
  );
}

/** 背景を操作できるまま開く */
export const NonModal = () => (
  <Dialog.Root modal={false}>
    <Dialog.Trigger>メモを追加</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>メモ</Dialog.Title>
      <Input aria-label="内容" />
    </Dialog.Content>
  </Dialog.Root>
);

/** 閉じる操作を断る */
export function Refused() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <div>
      <button onClick={() => setOpen(true)}>送信</button>
      <Dialog.Root open={open} onOpenChange={() => setCount((count) => count + 1)}>
        <Dialog.Content>
          <Dialog.Title>送信中</Dialog.Title>
          <form method="dialog">
            <button>ブラウザが閉じる</button>
          </form>
          <button onClick={() => setOpen(false)}>中断</button>
        </Dialog.Content>
      </Dialog.Root>
      <output>{count}</output>
    </div>
  );
}

export const Nested = () => (
  <Dialog.Root>
    <Dialog.Trigger>外側を開く</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>外側</Dialog.Title>
      <Dialog.Root>
        <Dialog.Trigger>内側を開く</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>内側</Dialog.Title>
          <button>内側のボタン</button>
        </Dialog.Content>
      </Dialog.Root>
    </Dialog.Content>
  </Dialog.Root>
);

/** 使う側が値を持ち、開いているかを表示する */
export function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Dialog.Trigger>詳細を表示</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>詳細</Dialog.Title>
        </Dialog.Content>
      </Dialog.Root>
      <output>{open ? "開いている" : "閉じている"}</output>
    </div>
  );
}

/** 入力のたびに Dialog の親を描き直す。複数の要素を返し、後ろに別の要素を続ける */
function Pair() {
  const [text, setText] = useState("");
  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger>件名を入力</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>入力</Dialog.Title>
          <Input
            aria-label="件名"
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
        </Dialog.Content>
      </Dialog.Root>
      <output>{text}</output>
    </>
  );
}
export const Rerendered = () => (
  <main>
    <Pair />
    <p>後ろの要素</p>
  </main>
);
