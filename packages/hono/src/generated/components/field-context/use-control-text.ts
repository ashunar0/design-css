// packages/react/src/components/field-context/use-control-text.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { createContext, useCallback, useContext, useId, useLayoutEffect } from "hono/jsx";
import { read, useAttribute, useValue, type MaybeSignal } from "../../../lib/state";
import { FieldContext } from "./field-context";
import { joinIds } from "@design-css/core/internal";

// Checkbox・RadioGroup の項目・Switch の、ラベルと補足文の結び付け。
// <label> の中の文字はすべて名前になるので、補足文を置いたら、名前をラベルだけに絞り、補足文は説明として読ませる

type Kind = "label" | "description";
type ControlText = {
  /** ラベルに id を渡していないときの id */
  defaultLabelId: string;
  labelId: () => string;
  /** 補足文を置いているときだけ入る */
  descriptionId: () => string | undefined;
  register: (kind: Kind, id: string) => () => void;
};

export const ControlTextContext = createContext<ControlText | null>(null);

/** 操作する要素とラベルを囲む <label> が呼び、戻り値を ControlTextContext に渡す */
export function useControlText(): ControlText {
  const defaultLabelId = `${useId()}-label`;
  const [label, setLabel] = useValue<string | undefined>(undefined);
  const [descriptionId, setDescription] = useValue<string | undefined>(undefined);
  const register = useCallback(
    (kind: Kind, id: string) => {
      const set = kind === "label" ? setLabel : setDescription;
      set(id);
      return () => set(undefined);
    },
    [setLabel, setDescription],
  );
  return {
    defaultLabelId,
    labelId: () => label() ?? defaultLabelId,
    descriptionId,
    register,
  };
}

type NameProps = {
  "aria-label"?: MaybeSignal<string | undefined>;
  "aria-labelledby"?: MaybeSignal<string | undefined>;
  "aria-describedby"?: MaybeSignal<string | undefined>;
};

/** 操作する要素の props に、名前と説明を足す。補足文がなければ何も変えない */
export function useControlTextProps<P extends NameProps>(props: P): P {
  const text = useContext(ControlTextContext);
  const field = useContext(FieldContext);
  if (!text) return props;
  return {
    ...props,
    "aria-labelledby": useAttribute(() => {
      const given = read(props["aria-labelledby"]);
      if (given !== undefined || !text.descriptionId() || props["aria-label"]) return given;
      // Field.Label がこの要素を指しているときは、その文も名前に含まれる
      return joinIds(field?.controlId && field.hasLabel() && field.labelId, text.labelId());
    }),
    "aria-describedby": useAttribute(() =>
      joinIds(text.descriptionId(), read(props["aria-describedby"])),
    ),
  };
}

/** ラベルに付ける id */
export function useControlLabelId(id: string | undefined) {
  const text = useContext(ControlTextContext);
  const register = text?.register;
  useLayoutEffect(() => (id ? register?.("label", id) : undefined), [register, id]);
  return id ?? text?.defaultLabelId;
}

/** 補足文に付ける id */
export function useControlDescriptionId(idProp: string | undefined) {
  const register = useContext(ControlTextContext)?.register;
  const generatedId = useId();
  const id = idProp ?? generatedId;
  useLayoutEffect(() => register?.("description", id), [register, id]);
  return id;
}
