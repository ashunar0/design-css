import { useState } from "react";
import { Button, Card, Dialog, Splitter } from "@design-css/react";
import { Item } from "../item";

const LONG = "一般社団法人 全国中小企業デジタル化推進支援機構 関東甲信越支部";
const LIST = ["INV-1024", "INV-1025", "INV-1026", "INV-1027", "INV-1028", "INV-1029"];

/** 余白とスクロールは、Panel の中の要素に付ける */
const Body = ({ children }: { children: React.ReactNode }) => (
  <div style={{ height: "100%", overflow: "auto", padding: "0.75rem", fontSize: "0.875rem" }}>
    {children}
  </div>
);

const Invoices = () => (
  <Body>
    {LIST.map((id) => (
      <div key={id}>{id}</div>
    ))}
  </Body>
);

function Collapsible() {
  const [size, setSize] = useState([30, 70]);
  const isOpen = size[0] !== 0;
  return (
    <div>
      <div className="row">
        <Button size="sm" emphasis="outline" onClick={() => setSize(isOpen ? [0, 100] : [30, 70])}>
          {isOpen ? "一覧を非表示" : "一覧を表示"}
        </Button>
      </div>
      <div style={{ height: 160, marginTop: "0.5rem" }}>
        <Splitter.Root
          panels={[
            { id: "list", minSize: 20, maxSize: 60, collapsible: true },
            { id: "detail", minSize: 40 },
          ]}
          size={size}
          onResize={(details) => setSize(details.size)}
        >
          <Splitter.Panel id="list">
            <Invoices />
          </Splitter.Panel>
          <Splitter.ResizeTrigger id="list:detail" aria-label="一覧の幅">
            <Splitter.ResizeTriggerIndicator />
          </Splitter.ResizeTrigger>
          <Splitter.Panel id="detail">
            <Body>{LONG}</Body>
          </Splitter.Panel>
        </Splitter.Root>
      </div>
    </div>
  );
}

const Basic = ({ disabled }: { disabled?: boolean }) => (
  <div style={{ height: 160 }}>
    <Splitter.Root
      panels={[
        { id: "list", minSize: 20 },
        { id: "detail", minSize: 30 },
      ]}
      defaultSize={[30, 70]}
    >
      <Splitter.Panel id="list">
        <Invoices />
      </Splitter.Panel>
      <Splitter.ResizeTrigger id="list:detail" disabled={disabled} aria-label="一覧の幅">
        <Splitter.ResizeTriggerIndicator />
      </Splitter.ResizeTrigger>
      <Splitter.Panel id="detail">
        <Body>{LONG}</Body>
      </Splitter.Panel>
    </Splitter.Root>
  </div>
);

export function SplitterSection() {
  return (
    <section id="splitter">
      <h2>Splitter</h2>
      <Item title="横">
        <Basic />
      </Item>
      <Item title="縦と横">
        <div style={{ height: 240 }}>
          <Splitter.Root panels={[{ id: "files" }, { id: "main" }]} defaultSize={[30, 70]}>
            <Splitter.Panel id="files">
              <Invoices />
            </Splitter.Panel>
            <Splitter.ResizeTrigger id="files:main">
              <Splitter.ResizeTriggerIndicator />
            </Splitter.ResizeTrigger>
            <Splitter.Panel id="main">
              <Splitter.Root
                orientation="vertical"
                panels={[{ id: "preview" }, { id: "history" }]}
                defaultSize={[60, 40]}
              >
                <Splitter.Panel id="preview">
                  <Body>{LONG}</Body>
                </Splitter.Panel>
                <Splitter.ResizeTrigger id="preview:history">
                  <Splitter.ResizeTriggerIndicator />
                </Splitter.ResizeTrigger>
                <Splitter.Panel id="history">
                  <Body>履歴はありません</Body>
                </Splitter.Panel>
              </Splitter.Root>
            </Splitter.Panel>
          </Splitter.Root>
        </div>
      </Item>
      <Item title="折りたたみ">
        <Collapsible />
      </Item>
      <Item title="無効">
        <Basic disabled />
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Body>
            <Basic />
          </Card.Body>
        </Card.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">請求書を比較</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>請求書の比較</Dialog.Title>
              <Dialog.Body>
                <Basic />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
