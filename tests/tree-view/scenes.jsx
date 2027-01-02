// TreeView の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Dialog } from "#ui/dialog";
import { createTreeCollection, TreeView } from "#ui/tree-view";

export const ITEMS = [
  {
    label: "Expense",
    value: "expense",
    children: [
      { label: "Travel", value: "travel", children: [{ label: "Train", value: "train" }] },
      { label: "Supplies", value: "supplies" },
    ],
  },
  { label: "Closed", value: "closed", disabled: true },
  { label: "Sales", value: "sales", children: [{ label: "Domestic", value: "domestic" }] },
  { label: "Misc", value: "misc" },
];

export function Basic(props) {
  const [selected, setSelected] = useState([]);
  return (
    <>
      <button>前</button>
      <TreeView
        items={ITEMS}
        aria-label="科目"
        onSelectionChange={({ selectedValue }) => setSelected(selectedValue)}
        {...props}
      />
      <button>後</button>
      <output>{selected.join(",")}</output>
    </>
  );
}
export const Multiple = () => <Basic selectionMode="multiple" defaultExpandedValue={["expense"]} />;
export const Selected = () => (
  <Basic defaultExpandedValue={["expense", "travel"]} defaultSelectedValue={["train"]} />
);

/** 開閉を外から変える */
export function Expanded() {
  const [value, setValue] = useState(["expense"]);
  return (
    <>
      <button onClick={() => setValue([])}>すべて閉じる</button>
      <TreeView
        items={ITEMS}
        aria-label="科目"
        expandedValue={value}
        onExpandedChange={({ expandedValue }) => setValue(expandedValue)}
      />
    </>
  );
}

/** 子の読み込み。1 回目は失敗する */
function createLoader() {
  let calls = 0;
  return async (item) => {
    const call = ++calls;
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (call === 1) throw new Error("通信エラー");
    return [{ label: `${item.label} ${call}`, value: "sales1" }];
  };
}

export function Lazy() {
  const [loadChildren] = useState(createLoader);
  return (
    <TreeView
      items={[{ label: "Sales", value: "sales", children: [] }]}
      aria-label="部署"
      loadChildren={loadChildren}
    />
  );
}

function Row({ node, indexPath }) {
  return (
    <TreeView.NodeProvider node={node} indexPath={indexPath}>
      <TreeView.Item>
        <TreeView.ItemText>{node.name}</TreeView.ItemText>
        <TreeView.NodeRenameInput />
      </TreeView.Item>
    </TreeView.NodeProvider>
  );
}

export function Rename() {
  const [files, setFiles] = useState([
    { id: "a", name: "見積書" },
    { id: "b", name: "請求書" },
  ]);
  return (
    <>
      <TreeView.Root
        collection={createTreeCollection({
          nodeToValue: (node) => node.id,
          nodeToString: (node) => node.name,
          rootNode: { id: "", name: "", children: files },
        })}
        canRename={() => true}
        onRenameComplete={({ value, label }) =>
          setFiles(files.map((file) => (file.id === value ? { ...file, name: label } : file)))
        }
      >
        <TreeView.Tree aria-label="ファイル">
          {files.map((node, index) => (
            <Row key={node.id + node.name} node={node} indexPath={[index]} />
          ))}
        </TreeView.Tree>
      </TreeView.Root>
      <input aria-label="メモ" />
    </>
  );
}

export const RenameInDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger>開く</Dialog.Trigger>
    <Dialog.Content aria-label="ファイルの選択">
      <Rename />
    </Dialog.Content>
  </Dialog.Root>
);

/** 20 件 × 25 件。すべて開く */
const GROUPS = Array.from({ length: 20 }, (_, group) => ({
  label: `Group ${group}`,
  value: `g${group}`,
  children: Array.from({ length: 25 }, (_, index) => ({
    label: `Item ${group}-${index}`,
    value: `g${group}-${index}`,
  })),
}));
export const Large = () => (
  <TreeView items={GROUPS} aria-label="大量" defaultExpandedValue={GROUPS.map((g) => g.value)} />
);
