// React 版の部品を Hono JSX 用に書き換える。構文木で場所を探し、その部分の文字だけを替えるので、コメントと整形は残る。
// 書き換え方を決めていない書き方は例外にする。動かない部品を、気づかずに出力しないため
import { parseSync } from "vite";

/** hono/jsx に、同じ名前と同じ引数であるもの */
const VALUES = new Set([
  "Fragment",
  "cloneElement",
  "createContext",
  "isValidElement",
  "useCallback",
  "useContext",
  "useId",
  "useLayoutEffect",
  "useMemo",
  "useRef",
  "useState",
]);
/** packages/hono/src/lib/effects.ts に、同じ名前で用意した hooks */
const EFFECTS = new Set(["useEffect", "useSyncExternalStore"]);
/** packages/hono/src/jsx.ts に、同じ名前で用意した型 */
const TYPES = new Set([
  "ChangeEvent",
  "ComponentProps",
  "CompositionEvent",
  "DragEvent",
  "FocusEvent",
  "KeyboardEvent",
  "MouseEvent",
  "PointerEvent",
  "ReactElement",
  "ReactNode",
  "Ref",
  "RefObject",
  "SyntheticEvent",
  "ToggleEvent",
]);

/** 要素に書く属性の名前。React と Hono で違うもの */
const ATTRIBUTES = {
  autoCapitalize: "autocapitalize",
  autoComplete: "autocomplete",
  className: "class",
  colSpan: "colspan",
  htmlFor: "for",
  popoverTarget: "popovertarget",
  popoverTargetAction: "popovertargetaction",
  tabIndex: "tabindex",
  autoCorrect: "autocorrect",
  inputMode: "inputmode",
  strokeWidth: "stroke-width",
  strokeLinecap: "stroke-linecap",
  strokeLinejoin: "stroke-linejoin",
};
// React の onFocus と onBlur は、中の要素のフォーカスでも呼ばれる。Hono では focus と blur がそのまま登録され、
// 中の要素の分は届かないので、親にも伝わる focusin と focusout にする
const FOCUS_ATTRIBUTES = { onBlur: "onFocusOut", onFocus: "onFocusIn" };
// 中にフォーカスできる要素を置けないので、focus と blur のままでも違いが出ない要素
const LEAF_TAGS = new Set(["input", "textarea"]);
// そのまま使える属性
const KEEP_ATTRIBUTES = new Set([
  "viewBox",
  "onCancel",
  "onChange",
  "onClick",
  "onClickCapture",
  "onClose",
  "onCompositionEnd",
  "onDragLeave",
  "onDragOver",
  "onDrop",
  "onError",
  "onKeyDown",
  "onLoad",
  "onMouseDown",
  "onPaste",
  "onPointerDown",
  "onPointerEnter",
  "onPointerLeave",
  "onPointerMove",
  "onScroll",
  "onToggle",
]);

const isNode = (value) => typeof value?.type === "string";
const childrenOf = (node) => Object.values(node).flat().filter(isNode);

/** 元のコードの、読み込み先の一覧 */
export function importsOf(source, file) {
  return parse(source, file)
    .body.filter((node) => node.source)
    .map((node) => node.source.value);
}

export function parse(source, file) {
  const { program, errors } = parseSync(file, source);
  if (errors.length) throw new Error(`${file} ${errors[0].message}`);
  return program;
}

/**
 * @param file 例外に書く名前。拡張子で構文を決める
 * @param types packages/hono/src/jsx.ts の、出力するファイルから見た場所
 * @param state packages/hono/src/lib/state.ts の、出力するファイルから見た場所
 * @param effects packages/hono/src/lib/effects.ts の、出力するファイルから見た場所
 * @param resolve 相対パスの読み込み先を、出力するファイルから見た場所に替える
 */
export function toHono(source, file, { types, state, effects, resolve }) {
  const edits = [];
  const replace = ({ start, end }, text) => edits.push({ start, end, text });
  const fail = ({ start }, message) => {
    const line = source.slice(0, start).split("\n").length;
    throw new Error(
      `${file}:${line} ${message}。scripts/lib/to-hono.mjs に書き換え方を足すか、React 版を両方で動く書き方に直す`,
    );
  };

  // 状態を読んでいる所。読む関数は current() のように引数なしで呼び、使う側が渡した値は read(value) で読む。
  // ref とイベントの中は、描画のときには読まないので見ない
  const isRead = ({ type, callee, arguments: args }) =>
    type === "CallExpression" &&
    callee.type === "Identifier" &&
    (callee.name === "read" || (args.length === 0 && !/^use[A-Z]/.test(callee.name)));
  const isHandler = (node) =>
    node.type === "JSXAttribute" && /^(on[A-Z]|ref$)/.test(node.name.name);
  // Part の zag は、いつも別に包むので、外側の式では読まないと見なす
  const isZag = (node) => node.type === "JSXAttribute" && node.name.name === "zag";
  const readsState = (node) =>
    !isHandler(node) && !isZag(node) && (isRead(node) || childrenOf(node).some(readsState));
  const callsHook = (node) =>
    (node.type === "CallExpression" &&
      /^use[A-Z]/.test(node.callee.name ?? node.callee.property?.name)) ||
    childrenOf(node).some(callsHook);

  /**
   * 状態を読む式を包み、変わったときに、そこだけが更新されるようにする。包まないと、部品全体が描き直される。
   * - 要素の属性と、部品に渡す props: computed(() => 式)
   * - Part の zag: () => 式（Part が、要素ごとに 1 つの computed にまとめる）
   * - 要素の中身: <Dynamic>{() => 式}</Dynamic>
   */
  const wrappers = new Set();
  function wrap(expression, kind) {
    if (callsHook(expression))
      fail(expression, "状態を読む式の中では hooks を呼べない。先に変数に入れる");
    const arrow = expression.type === "ObjectExpression" ? ["() => (", ")"] : ["() => ", ""];
    const [before, after] = { zag: ["", ""], attribute: ["computed(", ")"], child: ["", ""] }[kind];
    if (kind !== "zag") wrappers.add(kind === "child" ? "Dynamic" : "computed");
    replace({ start: expression.start, end: expression.start }, before + arrow[0]);
    replace({ start: expression.end, end: expression.end }, arrow[1] + after);
  }
  /** @returns 包んだか。包んだ式の中では、Part の zag だけを包む */
  function wrapState(node, parent, isWrapped) {
    // option={() => item()} のような関数は、すでに読む関数なので、そのまま渡す
    const { expression } = (node.type === "JSXAttribute" ? node.value : node) ?? {};
    if (expression?.type === "ArrowFunctionExpression") return false;
    if (
      node.type === "JSXAttribute" &&
      node.value?.type === "JSXExpressionContainer" &&
      !isHandler(node) &&
      readsState(node.value)
    ) {
      const kind = isZag(node) ? "zag" : "attribute";
      if (isWrapped && kind !== "zag") return true;
      wrap(node.value.expression, kind);
      return true;
    }
    if (isWrapped) return true;
    if (
      node.type === "JSXExpressionContainer" &&
      /^JSX(Element|Fragment)$/.test(parent?.type) &&
      readsState(node)
    ) {
      wrap(node.expression, "child");
      replace({ start: node.start, end: node.start }, "<Dynamic>");
      replace({ start: node.end, end: node.end }, "</Dynamic>");
      return true;
    }
    if (node.type === "JSXSpreadAttribute" && readsState(node))
      fail(node, "広げて渡す属性の中では、状態を読めない");
    return false;
  }

  function importReact(node) {
    const values = [];
    const effectNames = [];
    const typeNames = [];
    for (const specifier of node.specifiers) {
      const name = specifier.imported?.name;
      if (!name || specifier.local.name !== name)
        fail(specifier, "react の import は { 名前 } の形だけに対応している");
      const isType = node.importKind === "type" || specifier.importKind === "type";
      const isEffect = !isType && EFFECTS.has(name);
      if (!isEffect && !(isType ? TYPES : VALUES).has(name))
        fail(specifier, `${name} の書き換え方が決まっていない`);
      (isType ? typeNames : isEffect ? effectNames : values).push(name);
    }
    const line = (keyword, names, from) =>
      names.length ? [`${keyword} { ${names.join(", ")} } from "${from}";`] : [];
    replace(
      node,
      [
        ...line("import", values, "hono/jsx"),
        ...line("import", effectNames, effects),
        ...line("import type", typeNames, types),
      ].join("\n"),
    );
  }

  /** 関数の中の event.currentTarget に、要素の型を付ける。Hono のイベントは素の Event で、要素の型を持たない */
  function typeCurrentTarget(fn, element) {
    const event = fn.params[0]?.name;
    if (!event) return;
    const search = (node) => {
      if (
        node.type === "MemberExpression" &&
        node.property.name === "currentTarget" &&
        node.object.name === event
      )
        replace(node, `(${event}.currentTarget as ${element})`);
      else childrenOf(node).forEach(search);
    };
    search(fn.body);
  }

  function attribute(node, tag) {
    const { name } = node.name;
    if (typeof name !== "string") return;
    // Hono のブラウザ側は、false を渡すと属性を付けず、スペルチェックが有効になる。文字列は Hono の型が受けない
    if (name === "spellCheck" && node.value?.expression?.value === false)
      return replace(node, '{...({ spellcheck: "false" } as object)}');
    // React だけの指定。Hono は、サーバーの HTML との違いを警告しない
    if (name === "suppressHydrationWarning") return replace(node, "");
    if (/[A-Z]/.test(name) && name !== "readOnly") {
      if (ATTRIBUTES[name]) replace(node.name, ATTRIBUTES[name]);
      else if (FOCUS_ATTRIBUTES[name]) {
        if (!LEAF_TAGS.has(tag)) replace(node.name, FOCUS_ATTRIBUTES[name]);
      } else if (!KEEP_ATTRIBUTES.has(name))
        fail(node, `属性 ${name} の書き換え方が決まっていない`);
    }
    const value = node.value?.expression;
    // ref の関数の引数は、Hono では型が決まらない
    if (
      name === "ref" &&
      value?.type === "ArrowFunctionExpression" &&
      value.params[0]?.type === "Identifier" &&
      !value.params[0].typeAnnotation &&
      /^[a-z]/.test(tag)
    )
      replace(
        { start: value.params[0].end, end: value.params[0].end },
        `: HTMLElementTagNameMap["${tag}"] | null`,
      );
    if (
      name.startsWith("on") &&
      value?.type === "ArrowFunctionExpression" &&
      !value.params[0]?.typeAnnotation &&
      /^[a-z]/.test(tag)
    )
      typeCurrentTarget(value, `HTMLElementTagNameMap["${tag}"]`);
  }

  /** その場で書いたオブジェクト（条件で選ぶものも含む）の、属性の名前。変数や props は見ない */
  function spreadAttributes(node) {
    if (node.type === "ObjectExpression") {
      for (const { key } of node.properties)
        if (ATTRIBUTES[key?.name]) replace(key, ATTRIBUTES[key.name]);
    } else if (node.type === "ConditionalExpression")
      [node.consequent, node.alternate].forEach(spreadAttributes);
    else if (node.type === "LogicalExpression") spreadAttributes(node.right);
    else if (node.type === "ParenthesizedExpression") spreadAttributes(node.expression);
  }

  function visit(node, parent, isWrapped = false) {
    if (node.type === "ExpressionStatement" && node.directive === "use client") {
      // 後ろの空行も消す
      const blank = source.slice(node.end).match(/^\s*/)[0].length;
      return replace({ start: node.start, end: node.end + blank }, "");
    }
    if (node.source) {
      const from = node.source.value;
      if (from.startsWith(".")) return replace(node.source, JSON.stringify(resolve(from)));
      if (from === "react") return importReact(node);
      // createPortal は、同じ引数で hono/jsx/dom にある。ほかの react-dom の関数は、手で書いたファイルで使う
      if (
        from === "react-dom" &&
        node.specifiers.every(({ imported }) => imported?.name === "createPortal")
      )
        return replace(node.source, '"hono/jsx/dom"');
      // Zag.js の部品ごとの動き。React にも Hono にも依存しない（つなぐのは lib/zag.tsx）
      if (from.startsWith("@zag-js/") && from !== "@zag-js/react") return;
      // 部品の動き。React にも Hono にも依存しない
      if (from.startsWith("@design-css/core/")) return;
      return fail(node, `${from} は Hono で使えない`);
    }
    if (node.type === "JSXOpeningElement") {
      // 要素に直接書いた属性。Comp は、asChild でないときは要素になる
      const tag = node.name.name;
      const isElement = /^[a-z]/.test(tag ?? "") || tag === "Comp";
      for (const child of node.attributes) {
        if (child.type !== "JSXAttribute") continue;
        if (isElement) attribute(child, tag);
        // 部品に渡す props で、受け取る側でも名前が変わるもの
        else if (ATTRIBUTES[child.name.name]) replace(child.name, ATTRIBUTES[child.name.name]);
      }
    }
    // {...{ tabIndex: 0 }} のように、広げて渡すオブジェクトに書いた属性
    if (node.type === "JSXSpreadAttribute") spreadAttributes(node.argument);
    if (node.type === "ArrowFunctionExpression") {
      const type = node.params[0]?.typeAnnotation?.typeAnnotation;
      const element = type?.typeArguments?.params[0];
      if (element && type.typeName?.name?.endsWith("Event"))
        typeCurrentTarget(node, source.slice(element.start, element.end));
    }
    // Hono のイベントは、はじめから素の Event
    if (node.type === "MemberExpression" && node.property.name === "nativeEvent")
      replace({ start: node.object.end, end: node.end }, "");
    // props の名前としての className（Slot が、部品と子の分を合わせる所）
    if (node.type === "MemberExpression" && node.property.name === "className")
      replace(node.property, "class");
    // 部品の props の型に書いた、属性と同じ名前
    if (node.type === "TSPropertySignature" && ATTRIBUTES[node.key.name])
      replace(node.key, ATTRIBUTES[node.key.name]);
    if (node.type === "Literal" && node.value === "className") replace(node, '"class"');
    // { className } を取り出す書き方。変数の名前は変えない（class は変数の名前にできない）
    if (node.type === "Property" && node.key.name === "className")
      replace(node.key, node.shorthand ? "class: className" : "class");
    // 要素に渡すオブジェクトの defaultChecked。Hono では checked が最初の値になる。props から取り出す側は変えない
    if (node.type === "ObjectExpression")
      for (const property of node.properties)
        if (property.key?.name === "defaultChecked")
          replace(property.key, property.shorthand ? "checked: defaultChecked" : "checked");
    // Hono のサーバーは、readOnly={false} を readOnly="false" と出力し、読み取り専用になる。
    // 属性にも、部品の props と変数にも使う名前なので、すべて readonly にそろえる
    if ((node.type === "Identifier" || node.type === "JSXIdentifier") && node.name === "readOnly")
      replace({ start: node.start, end: node.start + node.name.length }, "readonly");
    const wrapped = wrapState(node, parent, isWrapped) || isWrapped;
    for (const child of childrenOf(node)) visit(child, node, wrapped);
  }
  const program = parse(source, file);
  visit(program);
  if (wrappers.size) {
    const first = program.body.find((node) => node.type === "ImportDeclaration");
    const imports = [
      ...(wrappers.has("computed") ? ['import { computed } from "hono/jsx/signal";\n'] : []),
      ...(wrappers.has("Dynamic") ? [`import { Dynamic } from "${state}";\n`] : []),
    ];
    replace({ start: first.start, end: first.start }, imports.join(""));
  }

  let result = source;
  // { readOnly } のような省略形では、同じ場所が名前と値の 2 回出てくる
  const unique = new Map(edits.map((edit) => [`${edit.start}:${edit.end}`, edit]));
  // 後ろから替える。同じ場所では、差し込むものが前に来るように、最後に替える
  for (const { start, end, text } of [...unique.values()].sort(
    (a, b) => b.start - a.start || b.end - a.end,
  ))
    result = result.slice(0, start) + text + result.slice(end);
  return result;
}
