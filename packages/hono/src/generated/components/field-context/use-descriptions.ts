// packages/react/src/components/field-context/use-descriptions.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { useCallback } from "hono/jsx";
import { useSyncExternalStore } from "../../../lib/effects";
import { useComputed, useValue, useWatch } from "../../../lib/state";
import { joinIds } from "@design-css/core/internal";

type Kind = "label" | "helper" | "error";

/** 置いたラベル・補足文・エラー文の id を伝える。戻り値を呼ぶと、外したことになる */
export type RegisterPart = (kind: Kind, id: string) => () => void;

const never = () => () => {};
/** サーバーで描いたときと、それをブラウザが引き継ぐ最初の描画だけ true */
const useServerRender = () =>
  useSyncExternalStore(
    never,
    () => false,
    () => true,
  );

/**
 * Field.Root が中に渡す値のうち、aria-describedby などに使う id。
 * サーバーでは、中に補足文とエラー文があるかわからないので、両方を指す。
 * ブラウザでは、置いてあるものだけを、エラー文、補足文の順に指す
 */
export function useDescriptions({
  invalid,
  helperTextId,
  errorTextId,
}: {
  invalid: () => boolean | undefined;
  helperTextId: string;
  errorTextId: string;
}) {
  const [label, setLabel] = useValue<string | undefined>(undefined);
  const [helper, setHelper] = useValue<string | undefined>(undefined);
  const [error, setError] = useValue<string | undefined>(undefined);
  const serverRender = useServerRender();
  const registerPart = useCallback<RegisterPart>(
    (kind, id) => {
      const set = { label: setLabel, helper: setHelper, error: setError }[kind];
      set(id);
      return () => set(undefined);
    },
    [setLabel, setHelper, setError],
  );
  const errorId = useComputed(() =>
    serverRender ? (invalid() ? errorTextId : undefined) : error(),
  );
  return {
    errorId,
    describedBy: useComputed(() => joinIds(errorId(), serverRender ? helperTextId : helper())),
    /** サーバーで描いた時点ではわからないので false */
    hasLabel: () => label() !== undefined,
    registerPart,
  };
}

/** ラベル・補足文・エラー文が呼ぶ。表示していない間は、id で undefined を返す */
export function useRegisterPart(
  register: RegisterPart | undefined,
  kind: Kind,
  id: () => string | undefined,
) {
  useWatch(id, (value) => (value ? register?.(kind, value) : undefined));
}
