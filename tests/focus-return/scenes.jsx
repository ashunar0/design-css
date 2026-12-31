// open だけで開く Dialog の見本。Dialog.Trigger を使わないので、どこから開いたかを自分で覚える必要がある
import { useLayoutEffect, useRef, useState } from "#jsx";
import { Button } from "#ui/button";
import { Combobox } from "#ui/combobox";
import { Dialog } from "#ui/dialog";
import { Input } from "#ui/input";
import { Menu } from "#ui/menu";
import { Popover } from "#ui/popover";
import { Select } from "#ui/select";

const Edit = ({ children, ...props }) => (
  <Dialog.Root open {...props}>
    <Dialog.Content>
      <Dialog.Title>編集</Dialog.Title>
      {children}
      <Dialog.CloseTrigger>完了</Dialog.CloseTrigger>
    </Dialog.Content>
  </Dialog.Root>
);

/** いろいろな場所から同じ Dialog を開く */
export function Sources() {
  const [isOpen, setIsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const open = () => setIsOpen(true);
  return (
    <main>
      <Button onClick={open}>編集</Button>
      <Menu.Root onSelect={open}>
        <Menu.Trigger>操作</Menu.Trigger>
        <Menu.Content>
          <Menu.Item value="edit">操作から編集</Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <Popover.Root>
        <Popover.Trigger>詳細</Popover.Trigger>
        <Popover.Content aria-label="詳細の中身">
          <button onClick={open}>詳細から編集</button>
        </Popover.Content>
      </Popover.Root>
      <Popover.Root open={isHistoryOpen} onOpenChange={({ open }) => setIsHistoryOpen(open)}>
        <Popover.Anchor>
          <Button onClick={() => setIsHistoryOpen(true)}>履歴</Button>
        </Popover.Anchor>
        <Popover.Content aria-label="履歴の中身">
          <button onClick={open}>履歴から編集</button>
        </Popover.Content>
      </Popover.Root>
      <Select
        items={["承認", "差し戻し"]}
        aria-label="処理"
        placeholder="選択"
        onValueChange={open}
      />
      {isOpen && <Edit onOpenChange={() => setIsOpen(false)} />}
    </main>
  );
}

/** 通信のあとで開く。通信は、テストが fetching.finish で終わらせる */
export const fetching = { finish: null };
export function AfterFetch() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <main>
      <Button onClick={() => (fetching.finish = () => setIsOpen(true))}>取得して編集</Button>
      <Input aria-label="番号" />
      {isOpen && <Edit onOpenChange={() => setIsOpen(false)} />}
    </main>
  );
}

/** 選択して一覧が閉じ、フォーカスが欄に戻ったあとで開く */
export function AfterSelect() {
  const [isOpen, setIsOpen] = useState(false);
  const save = () => (fetching.finish = () => setIsOpen(true));
  return (
    <main>
      <Select
        items={["承認", "差し戻し"]}
        aria-label="処理"
        placeholder="選択"
        onValueChange={save}
      />
      <Combobox items={["佐藤", "鈴木"]} aria-label="担当者" onValueChange={save} />
      {isOpen && <Edit onOpenChange={() => setIsOpen(false)} />}
    </main>
  );
}

/** 行のボタンから開く。行は、テストが rows.remove で消す */
export const rows = { remove: null };
export function Rows() {
  const headingRef = useRef(null);
  const [names, setNames] = useState(["商事", "物流", "製作所", "運輸"]);
  const [isOpen, setIsOpen] = useState(false);
  useLayoutEffect(() => {
    rows.remove = (name) => setNames((all) => all.filter((other) => other !== name));
  }, []);
  return (
    <main>
      <h2 ref={headingRef} tabIndex={-1}>
        取引先
      </h2>
      {names.map((name) => (
        <Button key={name} onClick={() => setIsOpen(true)}>
          {name}
        </Button>
      ))}
      {isOpen && <Edit onOpenChange={() => setIsOpen(false)} returnFocusTo={headingRef} />}
    </main>
  );
}

/** 閉じるのと同時に、使う側が入力欄にフォーカスを移す */
export function MovedByUser() {
  const inputRef = useRef(null);
  const [state, setState] = useState("最初");
  useLayoutEffect(() => {
    if (state === "閉じた") inputRef.current.focus();
  }, [state]);
  return (
    <main>
      <Button onClick={() => setState("開いた")}>編集</Button>
      <Input ref={inputRef} aria-label="番号" />
      {state === "開いた" && <Edit onOpenChange={() => setState("閉じた")} />}
    </main>
  );
}

/** フォーカスできる要素の中にボタンを置く */
export const InsideFocusable = () => (
  <ul tabIndex={-1}>
    <li>
      <Dialog.Root>
        <Dialog.Trigger>編集</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>編集</Dialog.Title>
          <Dialog.CloseTrigger>完了</Dialog.CloseTrigger>
        </Dialog.Content>
      </Dialog.Root>
    </li>
  </ul>
);
