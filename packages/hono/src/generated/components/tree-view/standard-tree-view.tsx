/** @jsxImportSource hono/jsx */
// packages/react/src/components/tree-view/standard-tree-view.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { read, useComputed, useValue, type MaybeSignal } from "../../../lib/state";
import { createTreeCollection, TreeView as Parts } from "./tree-view";

export { createTreeCollection, type TreeNode } from "./tree-view";

export type TreeViewItem = {
  label: string;
  value: string;
  disabled?: boolean;
  /** 名前の前に置くアイコン */
  icon?: ReactNode;
  /** 中の項目。空の配列なら、開いたときに loadChildren で読み込む */
  children?: readonly TreeViewItem[];
};

export type TreeViewProps = Omit<
  ComponentProps<typeof Parts.Root<TreeViewItem>>,
  "children" | "asChild" | "collection" | "loadChildren" | "onLoadChildrenComplete"
> & {
  items: MaybeSignal<readonly TreeViewItem[]>;
  /** 中の項目を、開いたときに読み込む。1 回だけ呼ぶ。失敗すると閉じたままになり、もう一度開くと呼び直す */
  loadChildren?: (item: TreeViewItem, details: { signal: AbortSignal }) => Promise<TreeViewItem[]>;
  /** 項目の中身を変える場合に使う */
  children?: (item: TreeViewItem) => ReactNode;
};

type NodeProps = {
  item: TreeViewItem;
  indexPath: number[];
  renderItem?: (item: TreeViewItem) => ReactNode;
};

function Node({ item, indexPath, renderItem }: NodeProps) {
  const { children } = item;
  const content = (Text: typeof Parts.ItemText) =>
    renderItem ? (
      renderItem(item)
    ) : (
      <>
        {item.icon}
        <Text>{item.label}</Text>
      </>
    );
  return (
    <Parts.NodeProvider node={item} indexPath={indexPath}>
      {children ? (
        <Parts.Branch>
          <Parts.BranchControl>
            <Parts.BranchIndicator />
            {content(Parts.BranchText)}
          </Parts.BranchControl>
          <Parts.BranchContent>
            <Parts.BranchIndentGuide />
            {children.map((child, index) => (
              <Node
                key={child.value}
                item={child}
                indexPath={[...indexPath, index]}
                renderItem={renderItem}
              />
            ))}
          </Parts.BranchContent>
        </Parts.Branch>
      ) : (
        <Parts.Item>{content(Parts.ItemText)}</Parts.Item>
      )}
    </Parts.NodeProvider>
  );
}

/** 読み込んだ項目を、元の一覧に加える */
const merge = (
  items: readonly TreeViewItem[],
  loaded: Record<string, readonly TreeViewItem[]>,
): TreeViewItem[] =>
  items.map((item) => {
    const children = item.children?.length ? item.children : loaded[item.value];
    return item.children && children ? { ...item, children: merge(children, loaded) } : item;
  });

/**
 * 標準の形の TreeView。aria-label と aria-labelledby は、一覧（Tree）に渡す。
 * 項目をリンクにする場合や、名前を変更できるようにする場合は、TreeView.Root から組み立てる
 */
function StandardTreeView({
  items,
  loadChildren,
  children,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: TreeViewProps) {
  const [loaded, setLoaded] = useValue<Record<string, readonly TreeViewItem[]>>({});
  const collection = useComputed(() =>
    createTreeCollection<TreeViewItem>({
      nodeToString: (item) => item.label,
      rootNode: { label: "", value: "", children: merge(read(items), loaded()) },
    }),
  );
  return (
    <Parts.Root<TreeViewItem>
      {...props}
      collection={computed(() => collection())}
      loadChildren={
        computed(() => loadChildren &&
        (({ node, signal }) =>
          loadChildren(node, { signal }).then((children) => {
            setLoaded({ ...loaded(), [node.value]: children });
            return children;
          })))
      }
    >
      <Parts.Tree
        {...(ariaLabel && { "aria-label": ariaLabel })}
        {...(ariaLabelledBy && { "aria-labelledby": ariaLabelledBy })}
      >
        <Dynamic>{() => collection().rootNode.children?.map((item, index) => (
          <Node key={item.value} item={item} indexPath={[index]} renderItem={children} />
        ))}</Dynamic>
      </Parts.Tree>
    </Parts.Root>
  );
}

export const TreeView = /* @__PURE__ */ Object.assign(StandardTreeView, Parts);
