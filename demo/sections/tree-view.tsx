import { useState } from "react";
import {
  Button,
  Card,
  createTreeCollection,
  Dialog,
  Icon,
  TreeView,
  type TreeViewItem,
} from "@design-css/react";
import { Item } from "../item";

const LONG = "一般社団法人 全国中小企業デジタル化推進支援機構 関東甲信越支部への請求書";

const ACCOUNTS: TreeViewItem[] = [
  {
    label: "経費",
    value: "expense",
    children: [
      {
        label: "旅費交通費",
        value: "travel",
        children: [
          { label: "電車・バス", value: "train" },
          { label: "タクシー", value: "taxi" },
        ],
      },
      { label: "消耗品費", value: "supplies" },
      { label: LONG, value: "long" },
    ],
  },
  { label: "売上", value: "sales", children: [{ label: "国内売上", value: "domestic" }] },
  { label: "雑費", value: "misc" },
  { label: "廃止した科目", value: "old", disabled: true },
];

/** Lucide の Folder と File */
const icon = (path: string) => (
  <Icon>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  </Icon>
);
const folder = icon(
  "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
);
const file = icon(
  "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4",
);

const deep = (depth: number): TreeViewItem =>
  depth === 12
    ? { label: LONG, value: "deep-end", icon: file }
    : {
        label: `${depth} 階層目`,
        value: `deep-${depth}`,
        icon: folder,
        children: [deep(depth + 1)],
      };
const DEEP = [deep(1)];

const wait = () => new Promise((resolve) => setTimeout(resolve, 1000));

type FileNode = { id: string; name: string; children?: FileNode[] };
const rename = (nodes: FileNode[], id: string, name: string): FileNode[] =>
  nodes.map((node) => ({
    ...node,
    name: node.id === id ? name : node.name,
    children: node.children && rename(node.children, id, name),
  }));

function FileRow({ node, indexPath }: { node: FileNode; indexPath: number[] }) {
  return (
    <TreeView.NodeProvider node={node} indexPath={indexPath}>
      {node.children ? (
        <TreeView.Branch>
          <TreeView.BranchControl>
            <TreeView.BranchIndicator />
            {folder}
            <TreeView.BranchText>{node.name}</TreeView.BranchText>
            <TreeView.NodeRenameInput />
          </TreeView.BranchControl>
          <TreeView.BranchContent>
            <TreeView.BranchIndentGuide />
            {node.children.map((child, index) => (
              <FileRow key={child.id} node={child} indexPath={[...indexPath, index]} />
            ))}
          </TreeView.BranchContent>
        </TreeView.Branch>
      ) : (
        <TreeView.Item>
          {file}
          <TreeView.ItemText>{node.name}</TreeView.ItemText>
          <TreeView.NodeRenameInput />
        </TreeView.Item>
      )}
    </TreeView.NodeProvider>
  );
}

function Files() {
  const [files, setFiles] = useState<FileNode[]>([
    { id: "contract", name: "契約書", children: [{ id: "a", name: "業務委託契約書.pdf" }] },
    { id: "b", name: "見積書.xlsx" },
  ]);
  return (
    <TreeView.Root
      collection={createTreeCollection<FileNode>({
        nodeToValue: (node) => node.id,
        nodeToString: (node) => node.name,
        rootNode: { id: "", name: "", children: files },
      })}
      defaultExpandedValue={["contract"]}
      canRename={() => true}
      onRenameComplete={({ value, label }) => setFiles(rename(files, value, label))}
    >
      <TreeView.Tree aria-label="ファイル">
        {files.map((node, index) => (
          <FileRow key={node.id} node={node} indexPath={[index]} />
        ))}
      </TreeView.Tree>
    </TreeView.Root>
  );
}

export function TreeViewSection() {
  const [selected, setSelected] = useState(["taxi"]);
  return (
    <section id="tree-view">
      <h2>TreeView</h2>
      <Item title="1 つ選択">
        <TreeView
          items={ACCOUNTS}
          aria-label="勘定科目"
          defaultExpandedValue={["expense", "travel"]}
          selectedValue={selected}
          onSelectionChange={({ selectedValue }) => setSelected(selectedValue)}
        />
      </Item>
      <Item title="複数選択">
        <TreeView
          items={ACCOUNTS}
          aria-label="対象の科目"
          selectionMode="multiple"
          defaultExpandedValue={["expense"]}
          defaultSelectedValue={["supplies", "sales"]}
        />
      </Item>
      <Item title="名前の変更">
        <Files />
      </Item>
      <Item title="後から読み込み">
        <TreeView
          items={[
            { label: "営業部", value: "sales", children: [] },
            { label: "開発部", value: "dev", children: [] },
          ]}
          aria-label="部署"
          loadChildren={async (item) => {
            await wait();
            return [1, 2].map((n) => ({
              label: `${item.label} ${n} 課`,
              value: `${item.value}${n}`,
            }));
          }}
        />
      </Item>
      <Item title="深い階層">
        <div style={{ maxWidth: "20rem" }}>
          <TreeView
            items={DEEP}
            aria-label="フォルダ"
            defaultExpandedValue={Array.from({ length: 11 }, (_, index) => `deep-${index + 1}`)}
          />
        </div>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Header>
            <Card.Title>勘定科目</Card.Title>
          </Card.Header>
          <Card.Body>
            <TreeView
              items={ACCOUNTS}
              aria-label="勘定科目の一覧"
              defaultExpandedValue={["expense"]}
            />
          </Card.Body>
        </Card.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">移動先を選択</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>移動先の選択</Dialog.Title>
              <Dialog.Body>
                <TreeView
                  items={ACCOUNTS}
                  aria-label="移動先"
                  defaultExpandedValue={["expense", "travel"]}
                  defaultSelectedValue={["taxi"]}
                />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
