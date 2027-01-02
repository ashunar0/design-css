/** @jsxImportSource hono/jsx */
// packages/react/src/components/tree-view/tree-view.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { Dynamic } from "../../../lib/state";
import type { TreeCollection } from "@zag-js/collection";
import * as treeView from "@zag-js/tree-view";
import { createContext, useContext, useLayoutEffect, useRef } from "hono/jsx";
import type { KeyboardEvent, ReactNode } from "../../../jsx";
import { splitProps } from "@design-css/core/internal";
import { read, useValue, type MaybeSignal } from "../../../lib/state";
import { Part, useMachine, type MachineProps, type PartProps } from "../../../lib/zag";
import { Spinner } from "../spinner";

// 動きは Zag.js、見た目は tree-view.css。
// data-scope と data-part を {...props} の後ろにも書く理由は select.tsx と同じ

type Tree = {
  api: treeView.Api;
  /** その項目が Tab で最初に移る先なら 0、ほかは -1。属性の名前が React と Hono で違うので、まとめて返す */
  getTabIndexProps: (node: treeView.NodeProps) => object;
};
const RootContext = createContext<(() => Tree) | null>(null);
const NodePropsContext = createContext<treeView.NodeProps | null>(null);

function useRoot() {
  const root = useContext(RootContext);
  if (!root) throw new Error("TreeView の部品は TreeView.Root の中に置く");
  return root;
}

function useNode() {
  const node = useContext(NodePropsContext);
  if (!node) throw new Error("TreeView.Item などは TreeView.NodeProvider の中に置く");
  return node;
}

/** 項目のデータ。形は自由で、値と名前の読み方を createTreeCollection に渡す */
export type TreeNode = {
  children?: readonly unknown[];
  /** 開いたときに読み込む項目の数。children がまだない項目に付ける */
  childrenCount?: number;
  disabled?: boolean;
};

/**
 * 項目のデータを作る。Root の collection に渡す。
 * children が空の配列の項目も、開閉できる項目として表示する。無効にする項目には disabled を付ける
 */
export const createTreeCollection = <T extends TreeNode>(
  options: Omit<Parameters<typeof treeView.collection<T>>[0], "isNodeDisabled">,
) =>
  treeView.collection<T>({
    nodeToChildrenCount: (node: T) => node.childrenCount ?? node.children?.length,
    ...options,
  });

/**
 * Zag.js は、最後にフォーカスした項目にしか Tab で移れない。その項目が閉じた中にあるか、なくなると、
 * ツリー全体に移れなくなる。見えている項目から選び直し、最初は選択中の項目に移る
 */
function getTabStop(service: treeView.Service, api: treeView.Api) {
  const values = new Set(
    service
      .computed("visibleNodes")
      .filter(({ node }) => !api.collection.getNodeDisabled(node))
      .map(({ node }) => api.collection.getNodeValue(node)),
  );
  return (
    [service.context.get("focusedValue"), ...api.selectedValue].find(
      (value) => value !== null && values.has(value),
    ) ?? values.values().next().value
  );
}

const connect = (
  service: treeView.Service,
  normalize: Parameters<typeof treeView.connect>[1],
): Tree => {
  const api = treeView.connect(service, normalize) as treeView.Api;
  const tabStop = getTabStop(service, api);
  return {
    api,
    getTabIndexProps: ({ node }) =>
      normalize.element({ tabIndex: api.collection.getNodeValue(node) === tabStop ? 0 : -1 }),
  };
};

type RootProps<T extends TreeNode> = Omit<PartProps<"div">, keyof treeView.Props> &
  Omit<MachineProps<treeView.Props<T>>, "collection"> & {
    collection: MaybeSignal<TreeCollection<T>>;
  };

function Root<T extends TreeNode>(props: RootProps<T>) {
  const [machineProps, rootProps] = splitProps(
    treeView.splitProps,
    // 値は signal のこともあるので、useMachine が読む
    props as Partial<treeView.Props>,
  );
  const [failures, setFailures] = useValue(0);
  const root = useMachine(treeView.machine, connect, () => ({
    ...machineProps,
    onLoadChildrenError(details: treeView.LoadChildrenErrorDetails) {
      // Zag.js は、読み込みに失敗した状態を同じオブジェクトに書く。React では描き直されず、読み込み中のまま残る
      setFailures(failures() + 1);
      machineProps.onLoadChildrenError?.(details);
    },
    translations: { treeLabel: "ツリー", renameInputLabel: "名前", ...read(props.translations) },
  }));
  return (
    <RootContext.Provider value={root}>
      <Part
        as="div"
        zag={() => root().api.getRootProps()}
        {...rootProps}
        data-scope="tree-view"
        data-part="root"
      />
    </RootContext.Provider>
  );
}

/** 開いている項目を読んだり、すべて開いたりするときに使う */
function Context({ children }: { children: (api: treeView.Api) => ReactNode }) {
  const root = useRoot();
  return children(root().api);
}

/** 項目の一覧。名前は aria-label か aria-labelledby で付ける */
function Tree(props: PartProps<"div">) {
  const root = useRoot();
  const zag = () => {
    const { onKeyDown, ...rest } = root().api.getTreeProps();
    return {
      ...rest,
      // Zag.js が指定するのは、用意していない見出しの id
      "aria-labelledby": undefined,
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        const { api } = root();
        const isSelectAll = event.key === "a" && (event.ctrlKey || event.metaKey);
        const isEditing = event.target instanceof HTMLInputElement;
        if (!isSelectAll || isEditing || event.defaultPrevented) return onKeyDown(event);
        // Zag.js は ⌘ だけに対応し、無効な項目と、閉じた中の項目も選択する
        event.preventDefault();
        if (rest["aria-multiselectable"])
          api.setSelectedValue(
            api
              .getVisibleNodes()
              .filter(({ node }) => !api.collection.getNodeDisabled(node))
              .map(({ node }) => api.collection.getNodeValue(node)),
          );
      },
    };
  };
  return <Part as="div" zag={() => zag()} {...props} data-scope="tree-view" data-part="tree" />;
}

/** 1 つの項目の範囲。要素は作らない。indexPath は、rootNode から見た位置（[0, 2] など） */
function NodeProvider({ node, indexPath, children }: treeView.NodeProps & { children: ReactNode }) {
  return (
    <NodePropsContext.Provider value={{ node, indexPath }}>{children}</NodePropsContext.Provider>
  );
}

/** 項目の状態（選択中、読み込み中など）で、表示を変えるときに使う */
function NodeContext({ children }: { children: (state: treeView.NodeState) => ReactNode }) {
  const root = useRoot();
  const node = useNode();
  return children(root().api.getNodeState(node));
}

/** 子を持つ項目。中に BranchControl と BranchContent を置く */
function Branch(props: PartProps<"div">) {
  const root = useRoot();
  const node = useNode();
  const zag = () => ({
    ...root().api.getBranchProps(node),
    // 読み上げる内容は、フォーカスを受ける BranchControl に付ける
    role: "none",
    "aria-level": undefined,
    "aria-selected": undefined,
    "aria-expanded": undefined,
    "aria-disabled": undefined,
    "aria-busy": undefined,
  });
  return <Part as="div" zag={() => zag()} {...props} data-scope="tree-view" data-part="branch" />;
}

/** 子を持つ項目の行。押すと、選択して開閉する */
function BranchControl(props: PartProps<"div">) {
  const root = useRoot();
  const node = useNode();
  const zag = () => {
    const { api, getTabIndexProps } = root();
    const state = api.getNodeState(node);
    return {
      ...api.getBranchControlProps(node),
      ...getTabIndexProps(node),
      role: "treeitem",
      "aria-level": state.depth,
      "aria-expanded": state.expanded ? "true" : "false",
      "aria-selected": state.disabled ? undefined : state.selected ? "true" : "false",
      "aria-disabled": state.disabled ? "true" : undefined,
    };
  };
  return <Part as="div" zag={() => zag()} {...props} data-scope="tree-view" data-part="branch-control" />;
}

/** 開くと下を向く。中身がなければ CSS が矢印を描き、読み込み中は Spinner になる */
function BranchIndicator({ children, ...props }: PartProps<"div">) {
  const root = useRoot();
  const node = useNode();
  const isLoading = () => root().api.getNodeState(node).loading;
  return (
    <Part
      as="div"
      zag={() => root().api.getBranchIndicatorProps(node)}
      {...props}
      data-scope="tree-view"
      data-part="branch-indicator"
    >
      <Dynamic>{() => children ?? (isLoading() && <Spinner size="sm" aria-hidden="true" />)}</Dynamic>
    </Part>
  );
}

function BranchText(props: PartProps<"span">) {
  const root = useRoot();
  const node = useNode();
  return (
    <Part
      as="span"
      zag={() => root().api.getBranchTextProps(node)}
      {...props}
      data-scope="tree-view"
      data-part="branch-text"
    />
  );
}

/** 中の項目を置く。閉じている間は隠す */
function BranchContent(props: PartProps<"div">) {
  const root = useRoot();
  const node = useNode();
  return (
    <Part
      as="div"
      zag={() => root().api.getBranchContentProps(node)}
      {...props}
      data-scope="tree-view"
      data-part="branch-content"
    />
  );
}

/** 字下げの位置に引く縦線。BranchContent の中に置く */
function BranchIndentGuide(props: PartProps<"div">) {
  const root = useRoot();
  const node = useNode();
  return (
    <Part
      as="div"
      zag={() => root().api.getBranchIndentGuideProps(node)}
      {...props}
      data-scope="tree-view"
      data-part="branch-indent-guide"
    />
  );
}

/** 子を持たない項目の行。リンクにする場合は、asChild で <a> を渡す */
function Item(props: PartProps<"div">) {
  const root = useRoot();
  const node = useNode();
  const zag = () => {
    const { api, getTabIndexProps } = root();
    return {
      ...api.getItemProps(node),
      ...getTabIndexProps(node),
      // aria-selected と二重に読み上げられる
      "aria-current": undefined,
    };
  };
  return <Part as="div" zag={() => zag()} {...props} data-scope="tree-view" data-part="item" />;
}

function ItemText(props: PartProps<"span">) {
  const root = useRoot();
  const node = useNode();
  return (
    <Part
      as="span"
      zag={() => root().api.getItemTextProps(node)}
      {...props}
      data-scope="tree-view"
      data-part="item-text"
    />
  );
}

/** 名前の変更中だけ、文字の代わりに表示する入力欄。Root に canRename を渡すと、F2 で変更を始められる */
function NodeRenameInput({ ref, ...props }: PartProps<"input">) {
  const root = useRoot();
  const node = useNode();
  const inputRef = useRef<HTMLInputElement | null>(null);
  // フォーカスが外れたときの名前が React と Hono で違うので、直接受ける。Zag.js より先に呼ぶ
  useLayoutEffect(() => {
    const input = inputRef.current;
    const onFocusOut = ({ relatedTarget }: { relatedTarget: EventTarget | null }) => {
      // 空のままでは、Zag.js は変更中の状態から戻らない
      if (input?.value.trim() === "") root().api.cancelRenaming();
      // Zag.js は、ほかの入力欄などに移っても、項目にフォーカスを戻す
      if (relatedTarget instanceof HTMLElement) setTimeout(() => relatedTarget.focus());
    };
    input?.addEventListener("focusout", onFocusOut, true);
    return () => input?.removeEventListener("focusout", onFocusOut, true);
  }, [root]);
  return (
    <Part
      as="input"
      zag={() => root().api.getNodeRenameInputProps(node)}
      {...props}
      ref={(element: HTMLInputElement | null) => {
        inputRef.current = element;
        if (typeof ref === "function") return ref(element);
        if (ref) ref.current = element;
      }}
      data-scope="tree-view"
      data-part="node-rename-input"
    />
  );
}

export const TreeView = {
  Root,
  Context,
  Tree,
  NodeProvider,
  NodeContext,
  Branch,
  BranchControl,
  BranchIndicator,
  BranchText,
  BranchContent,
  BranchIndentGuide,
  Item,
  ItemText,
  NodeRenameInput,
};
