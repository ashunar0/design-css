/** @jsxImportSource hono/jsx */
// packages/react/src/components/affix/affix.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { useContext, useId } from "hono/jsx";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { joinIds } from "@design-css/core/internal";
import { FieldContext, FieldsetDisabledContext } from "../field-context/field-context";
import type { InputSize } from "../input";

// 見た目は affix.css。単位や記号は、入力欄の枠の外に並べる
export type AffixProps = Omit<ComponentProps<"div">, "children"> & {
  /** 入力欄の前に置くもの。文字は、読み上げでは入力欄の説明として伝える */
  before?: ReactNode;
  /** 入力欄の後ろに置くもの */
  after?: ReactNode;
  /** 中の入力欄の size と同じ値にする */
  size?: InputSize;
  /** 入力欄 */
  children?: ReactNode;
};

const isText = (content: ReactNode) => typeof content === "string" || typeof content === "number";
const never = () => undefined;

/** 入力欄の前後に、単位・アイコン・ボタンなどを並べる */
export function Affix({ before, after, size, children, ...props }: AffixProps) {
  const id = useId();
  const field = useContext(FieldContext);
  const fieldsetDisabled = useContext(FieldsetDisabledContext);
  const disabled = () => fieldsetDisabled?.() || field?.disabled();
  const beforeId = isText(before) ? `${id}-before` : undefined;
  const afterId = isText(after) ? `${id}-after` : undefined;
  const textIds = joinIds(beforeId, afterId);
  const addon = (content: ReactNode, textId: string | undefined) =>
    content !== undefined &&
    content !== null &&
    content !== false && (
      // Field の id やエラーは、中の入力欄のもの。前後に置いた Select などには、無効だけを伝える
      <FieldContext.Provider value={null}>
        <FieldsetDisabledContext.Provider value={disabled}>
          <div id={textId} data-scope="affix" data-part="addon">
            {content}
          </div>
        </FieldsetDisabledContext.Provider>
      </FieldContext.Provider>
    );
  return (
    <div data-size={size} {...props} data-scope="affix" data-part="root">
      {addon(before, beforeId)}
      <FieldContext.Provider
        value={{
          // Field の外でも、単位を入力欄の説明にする
          ...(field ?? {
            labelId: `${id}-label`,
            helperTextId: `${id}-helper-text`,
            errorTextId: `${id}-error-text`,
            errorId: never,
            hasLabel: () => false,
            registerPart: () => () => {},
            disabled: never,
            invalid: never,
            required: never,
            readonly: never,
          }),
          describedBy: () => joinIds(textIds, field?.describedBy()),
        }}
      >
        <div data-scope="affix" data-part="control">
          {children}
        </div>
      </FieldContext.Provider>
      {addon(after, afterId)}
    </div>
  );
}
