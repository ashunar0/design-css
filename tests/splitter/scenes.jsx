// Splitter の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Dialog } from "#ui/dialog";
import { Splitter } from "#ui/splitter";

export const Basic = ({ disabled, children, ...props }) => (
  <div style={{ width: "401px", height: "200px", border: "0 solid" }}>
    <Splitter.Root
      panels={[
        { id: "a", minSize: 20, maxSize: 80 },
        { id: "b", minSize: 20 },
      ]}
      defaultSize={[40, 60]}
      style={{ border: 0 }}
      {...props}
    >
      <Splitter.Panel id="a">左</Splitter.Panel>
      <Splitter.ResizeTrigger id="a:b" disabled={disabled}>
        <Splitter.ResizeTriggerIndicator />
      </Splitter.ResizeTrigger>
      <Splitter.Panel id="b">{children ?? "右"}</Splitter.Panel>
    </Splitter.Root>
  </div>
);

export const Vertical = () => <Basic orientation="vertical" />;
export const Disabled = () => <Basic disabled />;
/** px で指定した大きさ */
export const Pixels = () => (
  <Basic panels={[{ id: "a", minSize: "100px" }, { id: "b" }]} defaultSize={["160px"]} />
);

/** ドラッグの邪魔になりやすい中身。最後の大きさを表示する */
export function Saved() {
  const [saved, setSaved] = useState("");
  return (
    <>
      <Basic onResizeEnd={({ size }) => setSaved(size.map(Math.round).join("+"))}>
        <iframe title="プレビュー" src="about:blank" style={{ width: "100%" }} />
        <p>選択できる文字</p>
      </Basic>
      <output>{saved}</output>
    </>
  );
}

/** 後ろの領域を折りたためる */
export function CollapsibleEnd() {
  const [saved, setSaved] = useState("");
  return (
    <>
      <Basic
        panels={[{ id: "a" }, { id: "b", minSize: 20, collapsible: true }]}
        onResizeEnd={({ size }) => setSaved(size.map(Math.round).join("+"))}
      />
      <output>{saved}</output>
    </>
  );
}

/** 外側のボタンで隠す */
export function Collapsible() {
  const [size, setSize] = useState([40, 60]);
  return (
    <>
      <button onClick={() => setSize([0, 100])}>隠す</button>
      <button onClick={() => setSize([40, 60])}>戻す</button>
      <Basic
        panels={[
          { id: "a", minSize: 20, collapsible: true },
          { id: "b", minSize: 20 },
        ]}
        size={size}
        onResize={(details) => setSize(details.size)}
      />
    </>
  );
}

export const WithContext = () => (
  <Basic>
    <Splitter.Context>
      {(api) => (
        <>
          <output>{Math.round(api.getSizes()[0])}</output>
          <button onClick={() => api.setSizes([50, 50])}>半分にする</button>
        </>
      )}
    </Splitter.Context>
  </Basic>
);

export const Nested = () => (
  <Basic>
    <Splitter.Root
      orientation="vertical"
      panels={[{ id: "c" }, { id: "d" }]}
      defaultSize={[50, 50]}
    >
      <Splitter.Panel id="c">上</Splitter.Panel>
      <Splitter.ResizeTrigger id="c:d" />
      <Splitter.Panel id="d">下</Splitter.Panel>
    </Splitter.Root>
  </Basic>
);

export const InDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger>開く</Dialog.Trigger>
    <Dialog.Content aria-label="比較">
      <Basic />
    </Dialog.Content>
  </Dialog.Root>
);
