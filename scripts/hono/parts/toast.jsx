// Toast の見本。通知は、検査から window.toaster で出す（画面のほかの場所からの呼び出し）
import { Button, Dialog, Toaster, toaster } from "ui";
import { useDirect, useSignal, useState } from "lib";

/** 通知の中に置く、状態を持つ部品 */
function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      回数 {count}
    </button>
  );
}

if (typeof document !== "undefined") {
  window.toaster = toaster;
  window.rich = () =>
    toaster.create({
      title: <b>要素の題名</b>,
      description: (
        <span>
          要素の<i>説明</i>
          <Counter />
        </span>
      ),
      action: { label: <u>要素のボタン</u> },
      duration: Infinity,
    });
}

/** サーバーで呼んだ通知は、残らない */
function Server() {
  if (typeof document === "undefined") toaster.create({ title: "サーバーの通知" });
  return (
    <div>
      <Button>保存</Button>
      <output>{typeof document === "undefined" ? toaster.getCount() : 0}</output>
      <Toaster />
    </div>
  );
}

/** HTML を比べる見本 */
export const markup = { Server };

function Page() {
  return (
    <main>
      <Button>外のボタン</Button>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>設定</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>設定</Dialog.Title>
          <Button onClick={() => toaster.success({ title: "中からの通知", duration: Infinity })}>
            中で知らせる
          </Button>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button>内側を開く</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>内側</Dialog.Title>
              <button type="button">内側のボタン</button>
            </Dialog.Content>
          </Dialog.Root>
        </Dialog.Content>
      </Dialog.Root>
      <Toaster />
    </main>
  );
}

/** 親の描き直し。値は signal で持つ */
function Live() {
  const [count, setCount] = useSignal(0);
  return (
    <main>
      <Button onClick={() => setCount(count + 1)}>数える</Button>
      <output>{count}</output>
      <Toaster label={`通知 ${count}`} closeLabel={`閉じる ${count}`} />
    </main>
  );
}

/** 名前を signal のまま渡す */
function Direct() {
  const [label, setLabel] = useDirect("通知");
  const [closeLabel, setCloseLabel] = useDirect("閉じる");
  return (
    <main>
      <Button onClick={() => setLabel("お知らせ")}>名前を変える</Button>
      <Button onClick={() => setCloseLabel("消す")}>ボタンの名前を変える</Button>
      <Toaster label={label} closeLabel={closeLabel} />
    </main>
  );
}

/** あとから表示し、途中で外す */
function Late() {
  const [isShown, setIsShown] = useState(false);
  return (
    <main>
      <Button onClick={() => setIsShown(!isShown)}>切り替え</Button>
      {isShown && <Toaster />}
    </main>
  );
}

/** 操作を確かめる画面 */
export const scenes = { Page, Live, Direct, Late };
