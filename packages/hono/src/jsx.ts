// Hono 版の部品の型。変換した部品は、React の型の代わりにここの同じ名前の型を読み込む。
// 属性の名前と型は、Hono で <button> などを直接書くときと同じ（class、readonly、tabindex、イベントは素の Event）
import type { Child, CSSProperties, JSX, RefObject } from "hono/jsx";
import type { JSX as Runtime } from "hono/jsx/jsx-runtime";
import type { MaybeSignal } from "./lib/state";

export type { RefObject };
export type ReactNode = Child;
export type ReactElement = Runtime.Element;

// E は、変換のときに event.currentTarget の型として使う
export type ChangeEvent<_E = Element> = globalThis.Event;
export type CompositionEvent<_E = Element> = globalThis.CompositionEvent;
export type FocusEvent<_E = Element> = globalThis.FocusEvent;
export type DragEvent<_E = Element> = globalThis.DragEvent;
export type KeyboardEvent<_E = Element> = globalThis.KeyboardEvent;
export type MouseEvent<_E = Element> = globalThis.MouseEvent;
export type PointerEvent<_E = Element> = globalThis.PointerEvent;
export type SyntheticEvent<_E = Element> = globalThis.Event;
export type ToggleEvent<_E = Element> = globalThis.ToggleEvent;

export type Ref<E> = ((element: E | null) => void | (() => void)) | RefObject<E | null> | null;

// hono/jsx の属性の型は、どんな名前も any で受ける。Omit などに渡すとほかの属性も any になるので、
// 名前の決まっている属性だけを取り出す
type Known<T> = {
  [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K];
};

// 真偽の値は受けない。Hono は、ブラウザでは "" か属性なしにするので、"true" / "false" で渡す
type Aria = string | number | undefined;
type AriaName =
  | "activedescendant"
  | "atomic"
  | "autocomplete"
  | "busy"
  | "checked"
  | "controls"
  | "current"
  | "details"
  | "disabled"
  | "errormessage"
  | "expanded"
  | "haspopup"
  | "hidden"
  | "invalid"
  | "keyshortcuts"
  | "level"
  | "live"
  | "modal"
  | "multiline"
  | "multiselectable"
  | "orientation"
  | "owns"
  | "placeholder"
  | "posinset"
  | "pressed"
  | "readonly"
  | "relevant"
  | "required"
  | "roledescription"
  | "selected"
  | "setsize"
  | "sort"
  | "valuemax"
  | "valuemin"
  | "valuenow"
  | "valuetext";

type Own<E> = {
  children?: ReactNode;
  ref?: Ref<E>;
  role?: string;
  class?: string;
  // 文字列は受けない。Progress のように、中で値を足す部品があるため
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  onCancel?: (event: Event) => void;
  onClose?: (event: Event) => void;
  onDragLeave?: (event: globalThis.DragEvent) => void;
  onDragOver?: (event: globalThis.DragEvent) => void;
  onDrop?: (event: globalThis.DragEvent) => void;
  onToggle?: (event: Event) => void;
} & { [K in AriaName as `aria-${K}`]?: Aria };

type ElementOf<T> = T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element;

// Hono の onFocus と onBlur は、React と違い、中の要素のフォーカスでは呼ばれない。違いに気づけるように、
// 中にフォーカスできる要素を置ける要素では受けず、onFocusIn と onFocusOut を使ってもらう。
// 部品が自分で受け取って onFocusIn につなぐものは、部品の props の型に書く
// 置けない要素では、逆に onFocus と onBlur だけを受ける。両方を渡すと、片方が呼ばれない部品があるため
type FocusName = "onFocus" | "onBlur";
type FocusInName = "onFocusIn" | "onFocusOut";
type Leaf = "a" | "button" | "input" | "select" | "textarea";

// イベントのほか、部品が中で読む id などは、signal では受けない
type ValueOnly =
  | "children"
  | "dangerouslySetInnerHTML"
  | "ref"
  | "id"
  | "style"
  | "role"
  | "aria-label"
  | "aria-labelledby"
  | "aria-describedby"
  | `on${string}`;
type WithSignal<T> = {
  [K in keyof T]: K extends ValueOnly ? T[K] : MaybeSignal<T[K]>;
};

type ElementProps<T extends keyof JSX.IntrinsicElements> = WithSignal<
  Omit<
    Known<JSX.IntrinsicElements[T]>,
    keyof Own<ElementOf<T>> | (T extends Leaf ? FocusInName : FocusName)
  > &
    Own<ElementOf<T>>
>;

/** 要素（"button" など）か、部品（typeof Dialog.Root など）の props */
export type ComponentProps<T> = T extends (props: infer P) => unknown
  ? P
  : T extends keyof JSX.IntrinsicElements
    ? ElementProps<T>
    : never;
