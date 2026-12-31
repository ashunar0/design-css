// 長押しとダブルクリックの見本。実行した回数を表示する
import { useState } from "#jsx";
import { Button } from "#ui/button";
import { Combobox } from "#ui/combobox";
import { Dialog } from "#ui/dialog";
import { Input } from "#ui/input";
import { Menu } from "#ui/menu";
import { Popover } from "#ui/popover";
import { Select } from "#ui/select";
import { Tag } from "#ui/tag";

/** 実行した回数を output に表示する。count(名前) が、数える関数を返す */
function Counter({ children }) {
  const [counts, setCounts] = useState({});
  const count = (name) => (event) => {
    event?.preventDefault?.();
    setCounts((all) => ({ ...all, [name]: (all[name] ?? 0) + 1 }));
  };
  return (
    <main>
      {children(count)}
      <output>{JSON.stringify(counts)}</output>
    </main>
  );
}

function Tags() {
  const [names, setNames] = useState(["A", "B", "C"]);
  return (
    <Tag.Group aria-label="条件">
      {names.map((name) => (
        <Tag.Root key={name}>
          {name}
          <Tag.Remove
            aria-label={`${name}を外す`}
            onClick={() => setNames((all) => all.filter((other) => other !== name))}
          />
        </Tag.Root>
      ))}
    </Tag.Group>
  );
}

export const Buttons = () => (
  <Counter>
    {(count) => (
      <>
        <Button onClick={count("計算")}>計算</Button>
        <Button asChild>
          <a href="#next" onClick={count("リンク")}>
            リンク
          </a>
        </Button>
        <form onSubmit={count("送信")}>
          <textarea aria-label="備考" />
          <Button type="submit">送信</Button>
        </form>
        <Tags />
      </>
    )}
  </Counter>
);

/** 開いた先の最初の要素が、Enter で実行されるもの */
export const Openers = () => (
  <Counter>
    {(count) => (
      <>
        <Dialog.Root>
          <Dialog.Trigger>Dialog</Dialog.Trigger>
          <Dialog.Content aria-label="Dialog の中身">
            <button onClick={count("実行")}>実行</button>
            <Dialog.CloseTrigger>Dialog を閉じる</Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Root>
        <Dialog.Root role="alertdialog">
          <Dialog.Trigger>alertdialog</Dialog.Trigger>
          <Dialog.Content aria-label="alertdialog の中身">
            <button onClick={count("実行")}>削除</button>
            <Dialog.CloseTrigger onClick={count("実行")}>キャンセル</Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Root>
        <Popover.Root>
          <Popover.Trigger>Popover</Popover.Trigger>
          <Popover.Content aria-label="Popover の中身">
            <button onClick={count("実行")}>実行</button>
            <Popover.CloseTrigger>Popover を閉じる</Popover.CloseTrigger>
          </Popover.Content>
        </Popover.Root>
        <Menu.Root>
          <Menu.Trigger>Menu</Menu.Trigger>
          <Menu.Content>
            <Menu.Item value="edit" onSelect={count("編集")}>
              編集
            </Menu.Item>
            <Menu.Item value="delete" onSelect={count("削除")}>
              削除
            </Menu.Item>
          </Menu.Content>
        </Menu.Root>
        <Select
          items={["管理者", "編集者"]}
          aria-label="Select"
          placeholder="未選択"
          onValueChange={count("選択")}
        />
        <form onSubmit={count("送信")}>
          <Combobox items={["管理者", "編集者"]} aria-label="Combobox" />
        </form>
      </>
    )}
  </Counter>
);

/** ボタンが左上、開いた Dialog が中央にあり、ボタンの場所は背面になる */
export const Corner = () => (
  <Dialog.Root>
    <Dialog.Trigger>開く</Dialog.Trigger>
    <Dialog.Content aria-label="確認">
      <Input aria-label="理由" />
    </Dialog.Content>
  </Dialog.Root>
);

/** 最初から開いている */
export const AlreadyOpen = () => (
  <Dialog.Root defaultOpen>
    <Dialog.Content aria-label="確認">
      <Input aria-label="理由" />
    </Dialog.Content>
  </Dialog.Root>
);
