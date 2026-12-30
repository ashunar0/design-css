import { computed } from "hono/jsx/signal";
import { useOnce } from "./signal";

type Props = Record<string, unknown>;

export type SpreadOptions = {
  /** true を返した属性は書き換えない。最初に付けた値が残る */
  isFixed?: (name: string) => boolean;
};

const isHandler = (name: string) => name.startsWith("on");

// 数値に px を付けない CSS の項目。Hono と React で同じ
const UNITLESS =
  /^(?:a|border-im|column(?:-c|s)|flex(?:$|-[^b])|grid-(?!.*gap)(?:ar|[^a])|font-w|li|or|sca|st|ta|wido|z)|ty$/;

function toStyle(style: object = {}) {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(style)) {
    if (value == null) continue;
    const name = key.startsWith("--")
      ? key
      : key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    const isLength =
      typeof value === "number" && value !== 0 && !name.startsWith("--") && !UNITLESS.test(name);
    result[name] = `${value}${isLength ? "px" : ""}`;
  }
  return result;
}

/** 属性と style に分ける。イベントは入れない */
function split({ style, ...props }: Props) {
  const attributes: Props = {};
  for (const name in props) if (!isHandler(name)) attributes[name] = props[name];
  return { attributes, style: toStyle(style as object | undefined) };
}

/** 変わった項目だけを書く */
function eachChange(before: Props, after: Props, write: (name: string, value: unknown) => void) {
  for (const name in after) if (before[name] !== after[name]) write(name, after[name]);
  for (const name in before) if (!(name in after)) write(name, undefined);
}

const toClasses = (value: unknown) =>
  typeof value === "string" ? value.split(/\s+/).filter(Boolean) : [];

/**
 * 要素に広げて付ける属性を返す。<div {...useSpreadProps(() => api.value.getPositionerProps())}>
 *
 * Hono には最初の属性だけを渡し、そのあとは、変わったものをここで要素に書く。
 * - style を Hono に渡すと、変わったときに全部を消して書き直すので、Zag.js が要素に直接書いた位置（--x など）も消える
 * - 属性ごとに signal を渡すと、200 項目の一覧では signal が数千個になって遅い
 *
 * 戻り値の ref は、この処理に使う。ほかの ref も付ける場合は、両方を呼ぶ関数を渡す
 */
export function useSpreadProps(
  getProps: () => object,
  { isFixed = () => false }: SpreadOptions = {},
): Props & { ref: (element: HTMLElement) => () => void } {
  const current = computed(() => getProps() as Props);
  const createRef = (first: ReturnType<typeof split>) => (element: HTMLElement) => {
    let before = first;
    return current.subscribe((next) => {
      const after = split(next);
      eachChange(before.attributes, after.attributes, (name, value) => {
        // ほかの処理が付けた class を消さない
        if (name === "class") {
          element.classList.remove(...toClasses(before.attributes.class));
          element.classList.add(...toClasses(value));
          return;
        }
        if (held.isFixed(name)) return;
        if (value == null || value === false) element.removeAttribute(name);
        else element.setAttribute(name, value === true ? "" : String(value));
      });
      eachChange(before.style, after.style, (name, value) =>
        element.style.setProperty(name, (value as string) ?? null),
      );
      before = after;
    });
  };
  // 要素の数だけ作られるので、1 つにまとめる。分けると、一覧の項目を増やすときに遅い
  const held = useOnce(() => {
    const first = split(current.peek());
    return { first, isFixed, handlers: {} as Props, ref: createRef(first) };
  });
  held.isFixed = isFixed;
  const { first, handlers, ref } = held;

  // いつも同じ関数を渡し、呼ばれたときに最新のものを読む
  for (const name of Object.keys(current.peek()).filter(isHandler))
    handlers[name] ??= (event: Event) =>
      (current.peek()[name] as ((event: Event) => void) | undefined)?.(event);

  const style = Object.entries(first.style)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  // class だけは今の値を渡す。ほかの class が変わって描き直すと、Hono が全体を書き直すため
  const now = current.peek().class;
  return {
    ...first.attributes,
    ...(now ? { class: now } : {}),
    ...(style && { style }),
    ...handlers,
    ref,
  };
}
