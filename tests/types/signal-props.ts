// signal をそのまま渡せる属性の型の確認。動かさず、pnpm typecheck で調べる。
// テストは JavaScript なので、型の間違いが見つからない
import { computed, signal } from "hono/jsx/signal";
import type { ComponentProps } from "../../packages/hono/src/jsx";
import type {
  Button,
  Dialog,
  Field,
  Input,
  Link,
  NumberInput,
  PasswordInput,
  Textarea,
} from "@design-css/hono";

const text = signal("");
const on = signal(false);
const maybeText = computed(() => text.value || undefined);

export const accepted = [
  { value: text, disabled: on, placeholder: maybeText } satisfies ComponentProps<typeof Input>,
  { value: text, readonly: on } satisfies ComponentProps<typeof Textarea>,
  { value: text, required: on } satisfies ComponentProps<typeof Field.Input>,
  { value: text } satisfies ComponentProps<typeof Field.Textarea>,
  { defaultValue: "最初", size: "sm" } satisfies ComponentProps<typeof Textarea>,
  { defaultValue: "最初" } satisfies ComponentProps<typeof Field.Textarea>,
  { flushed: true } satisfies ComponentProps<typeof Input>,
  { flushed: true } satisfies ComponentProps<typeof Field.Input>,
  { flushed: true } satisfies ComponentProps<typeof PasswordInput>,
  { value: text, disabled: on } satisfies ComponentProps<typeof NumberInput>,
  { loading: on, disabled: on, title: maybeText, class: text } satisfies ComponentProps<
    typeof Button
  >,
  { href: text, class: maybeText } satisfies ComponentProps<typeof Link>,
  { class: text } satisfies ComponentProps<typeof Dialog.Content>,
];

export const rejected = [
  // @ts-expect-error 部品が中で値を読む
  { id: text } satisfies ComponentProps<typeof Input>,
  // @ts-expect-error 下線だけの形は、1 行の入力欄だけにある
  { flushed: true } satisfies ComponentProps<typeof Textarea>,
  // @ts-expect-error イベントは関数で渡す
  { onClick: signal(() => {}) } satisfies ComponentProps<typeof Button>,
  // @ts-expect-error 値の型が違う
  { disabled: text } satisfies ComponentProps<typeof Button>,
];
