// packages/react/src/lib/use-presence.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { useComputed, useValue, useWatch } from "../../lib/state";

/** 閉じている間の要素を描かない指定。Select.Root などに渡す */
export type PresenceProps = {
  /** 初めて開くまで描かない */
  lazyMount?: boolean;
  /** 閉じたら消す */
  unmountOnExit?: boolean;
};

/**
 * 一覧などを、描くか（isMounted）と、隠すか（hidden）。
 * 閉じたときは、次のフレームまで隠さない。項目の選択で Dialog を開くと、Dialog は、その時点でフォーカスのある
 * 一覧から、戻り先のボタンを探す。すぐに隠すと、フォーカスが先に外れて見つからない
 */
export function usePresence(
  open: () => boolean,
  { lazyMount = false, unmountOnExit = false }: PresenceProps = {},
) {
  const [phase, setPhase] = useValue<"initial" | "shown" | "closed">(() =>
    open() ? "shown" : "initial",
  );
  useWatch(open, (isOpen) => {
    if (isOpen) return setPhase("shown");
    if (phase() === "initial") return;
    const frame = requestAnimationFrame(() => setPhase("closed"));
    return () => cancelAnimationFrame(frame);
  });
  const isPresent = () => open() || phase() === "shown";
  return {
    hidden: () => !isPresent(),
    isMounted: useComputed(
      () => isPresent() || (phase() === "initial" ? !lazyMount : !unmountOnExit),
    ),
  };
}
