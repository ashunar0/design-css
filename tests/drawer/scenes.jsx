// Drawer の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Button } from "#ui/button";
import { DatePicker } from "#ui/date-picker";
import { Dialog } from "#ui/dialog";
import { Drawer } from "#ui/drawer";
import { Input } from "#ui/input";
import { Select } from "#ui/select";
import { Sidebar } from "#ui/sidebar";
import { Toaster, toaster } from "#ui/toast";

const lines = Array.from({ length: 60 }, (_, index) => `${index + 1} 行目`);
const Lines = () => lines.map((line) => <p key={line}>{line}</p>);

/** 3 つの位置。下から開くものは、中身が短い */
export const Placements = () => (
  <main>
    <Drawer.Root>
      <Drawer.Trigger>標準</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>標準</Drawer.Title>
        <Input aria-label="名前" />
      </Drawer.Content>
    </Drawer.Root>
    <Drawer.Root placement="left">
      <Drawer.Trigger>左</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>左</Drawer.Title>
        <Input aria-label="名前" />
      </Drawer.Content>
    </Drawer.Root>
    <Drawer.Root placement="bottom">
      <Drawer.Trigger>下</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>下</Drawer.Title>
        <Input aria-label="名前" />
      </Drawer.Content>
    </Drawer.Root>
  </main>
);

/** 長い中身。Body を使うものと、使わないもの */
export const Long = () => (
  <main>
    <Drawer.Root>
      <Drawer.Trigger>Body あり</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>履歴</Drawer.Title>
        <Drawer.Body>
          <Lines />
        </Drawer.Body>
        <Drawer.Footer>
          <Button>末尾のボタン</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
    <Drawer.Root placement="bottom">
      <Drawer.Trigger>下の Body あり</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>履歴</Drawer.Title>
        <Drawer.Body>
          <Lines />
        </Drawer.Body>
        <Drawer.Footer>
          <Button>末尾のボタン</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
    <Drawer.Root>
      <Drawer.Trigger>Body なし</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>履歴</Drawer.Title>
        <Lines />
        <Drawer.Footer>
          <Button>末尾のボタン</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  </main>
);

/** フォームで Body と Footer を囲む。閉じている間は中身を描かない */
export const Form = () => (
  <main>
    <Drawer.Root unmountOnExit>
      <Drawer.Trigger asChild>
        <Button>経費を登録</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>経費の登録</Drawer.Title>
        <form onSubmit={(event) => event.preventDefault()}>
          <Drawer.Body>
            <Select aria-label="区分" items={["交通費", "宿泊費"]} />
            <Lines />
            <DatePicker.Root>
              <DatePicker.Control>
                <DatePicker.Input aria-label="利用日" />
                <DatePicker.Trigger />
              </DatePicker.Control>
              <DatePicker.Content />
            </DatePicker.Root>
          </Drawer.Body>
          <Drawer.Footer>
            <Dialog.Root>
              <Dialog.Trigger>破棄</Dialog.Trigger>
              <Dialog.Content>
                <Dialog.Title>破棄しますか？</Dialog.Title>
                <Dialog.CloseTrigger>やめる</Dialog.CloseTrigger>
              </Dialog.Content>
            </Dialog.Root>
            <Button onClick={() => toaster.create({ title: "保存しました", duration: Infinity })}>
              保存
            </Button>
          </Drawer.Footer>
        </form>
      </Drawer.Content>
    </Drawer.Root>
    <Toaster />
  </main>
);

/** 目次。リンクを押すと閉じ、ページの中の見出しに移る */
export function Contents() {
  const [current, setCurrent] = useState("はじめに");
  return (
    <main>
      <Drawer.Root placement="left">
        <Drawer.Trigger>目次を開く</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Title>目次</Drawer.Title>
          <Drawer.Body>
            <Sidebar.Content aria-label="目次">
              <Sidebar.Group>
                {["はじめに", "使い方"].map((name) => (
                  <Sidebar.MenuItem key={name}>
                    <Drawer.CloseTrigger asChild>
                      <Sidebar.MenuButton
                        href={name === "使い方" ? "#usage" : "#intro"}
                        current={name === current}
                        onClick={() => setCurrent(name)}
                      >
                        {name}
                      </Sidebar.MenuButton>
                    </Drawer.CloseTrigger>
                  </Sidebar.MenuItem>
                ))}
              </Sidebar.Group>
            </Sidebar.Content>
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
      <h2 id="intro">はじめに</h2>
      <div style={{ height: "200vh" }} />
      <h2 id="usage">使い方</h2>
      <div style={{ height: "200vh" }} />
    </main>
  );
}
