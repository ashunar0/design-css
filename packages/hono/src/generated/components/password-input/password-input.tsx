/** @jsxImportSource hono/jsx */
// packages/react/src/components/password-input/password-input.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { useRef } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { pressOnce } from "@design-css/core/internal";
import { read, useValue, useWatch, type MaybeSignal } from "../../../lib/state";
import { useTextValue } from "../../../lib/use-text-value";
import { useFieldControlProps, useFieldReadOnly } from "../field-context/field-context";
import { Icon } from "../icon";
import type { InputSize } from "../input";

// 枠の見た目は input.css、中の並びは password-input.css
export type PasswordInputProps = Omit<ComponentProps<"input">, "size" | "type"> & {
  size?: InputSize;
  /** 枠をなくし、下線だけにする */
  flushed?: boolean;
  invalid?: MaybeSignal<boolean | undefined>;
  /** 最初の値。value と違い、そのあとの値は部品に任せる */
  defaultValue?: string;
};

/**
 * パスワードの入力欄。右端のボタンで、文字の表示を切り替える。
 * 新しいパスワードを決める欄では、autoComplete="new-password" を指定する
 */
export function PasswordInput({ size, flushed, ref, ...inputProps }: PasswordInputProps) {
  const readonly = useFieldReadOnly(inputProps.readonly);
  const {
    invalid,
    "aria-invalid": ariaInvalid,
    ...props
  } = useFieldControlProps(useTextValue(inputProps));
  const isInvalid = () => read(invalid) || String(read(ariaInvalid)) === "true";
  const [visible, setVisible] = useValue(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // 表示したまま送信すると、ブラウザがパスワードとして保存せず、ふつうの入力の履歴に残すことがある
  useWatch(visible, (isVisible) => {
    const form = inputRef.current?.form;
    if (!isVisible || !form) return;
    const hide = () => setVisible(false);
    // capture で、使う側の onSubmit より先に受け取る。先に使う側の値が変わって描き直されると、
    // 呼ばれる前に登録が外れることがある
    form.addEventListener("submit", hide, { capture: true });
    form.addEventListener("reset", hide, { capture: true });
    return () => {
      form.removeEventListener("submit", hide, { capture: true });
      form.removeEventListener("reset", hide, { capture: true });
    };
  });

  return (
    <div
      data-size={size}
      data-flushed={flushed ? "" : undefined}
      data-invalid={computed(() => isInvalid() ? "" : undefined)}
      data-disabled={computed(() => read(props.disabled) ? "" : undefined)}
      data-scope="password-input"
      data-part="control"
    >
      <input
        autocomplete="current-password"
        autocapitalize="off"
        {...({ spellcheck: "false" } as object)}
        {...props}
        readonly={computed(() => readonly())}
        aria-invalid={computed(() => read(invalid) ? "true" : read(ariaInvalid))}
        type={computed(() => visible() ? "text" : "password")}
        ref={(node: HTMLElementTagNameMap["input"] | null) => {
          inputRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        data-scope="password-input"
        data-part="input"
      />
      <button
        type="button"
        aria-label={computed(() => visible() ? "パスワードを非表示" : "パスワードを表示")}
        aria-controls={props.id}
        disabled={props.disabled}
        // 押しても、入力欄のフォーカスとカーソルの位置を保つ
        onMouseDown={(event) => event.preventDefault()}
        onKeyDown={pressOnce()}
        onClick={() => setVisible(!visible())}
        data-scope="password-input"
        data-part="trigger"
      >
        <Icon>
          {/* Lucide の Eye / EyeOff と同じ形 */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width={2}
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <Dynamic>{() => visible() ? (
              <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49M14.084 14.158a3 3 0 0 1-4.242-4.242M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143M2 2l20 20" />
            ) : (
              <>
                <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}</Dynamic>
          </svg>
        </Icon>
      </button>
    </div>
  );
}
