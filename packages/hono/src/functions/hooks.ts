import { computed, effect, type ReadonlySignal, signal } from "hono/jsx/signal";
import {
  type CopyState,
  createCopy,
  trackHeading,
  onHotkey,
  warnBeforeLeave,
  createSubmitGuard,
  watchVisible,
} from "@design-css/core/functions";

type Ref = { current: HTMLElement | null };

/** 最初に 1 回だけ作り、再描画しても同じものを返す */
function useOnce<T>(create: () => T): T {
  const held = signal<{ made?: { value: T } }>({}).peek();
  return (held.made ??= { value: create() }).value;
}

/**
 * 画面の更新が終わってから start を呼ぶ。effect は、要素ができる前に実行されるため。
 * 返り値は、start が返した関数で終了する関数
 */
function afterUpdate(start: () => (() => void) | undefined) {
  let isActive = true;
  let stop: (() => void) | undefined;
  queueMicrotask(() => {
    if (isActive) stop = start();
  });
  return () => {
    isActive = false;
    stop?.();
  };
}

/** コピーのボタン。state は "idle"・"copied"・"failed" の signal */
export function useCopy(timeout?: number) {
  const state = signal<CopyState>("idle");
  const behavior = useOnce(() =>
    createCopy((next) => {
      state.value = next;
    }, timeout),
  );
  effect(() => behavior.dispose);
  return { state: state as ReadonlySignal<CopyState>, copy: behavior.copy };
}

/** 二重送信の防止。run に渡した処理が終わるまで、次の run を無視する。isPending は signal */
export function useSubmitGuard() {
  const isPending = signal(false);
  const run = useOnce(() =>
    createSubmitGuard((next) => {
      isPending.value = next;
    }),
  );
  return { isPending: isPending as ReadonlySignal<boolean>, run };
}

/**
 * isDirty が true の間、ページを離れる前にブラウザの確認を表示する。
 * 返り値は、すぐに解除する関数。保存した直後に location で移動する場合は、移動の前に呼ぶ。
 * signal の変更は、移動が始まるまでに反映されないことがあるため
 */
export function useLeaveWarning(isDirty: ReadonlySignal<boolean>) {
  const { allowLeave, start } = useOnce(() => {
    let stop: (() => void) | undefined;
    const allowLeave = () => stop?.();
    const start = () => {
      stop = warnBeforeLeave();
      return allowLeave;
    };
    return { allowLeave, start };
  });
  effect(() => (isDirty.value ? start() : undefined));
  return allowLeave;
}

/** キーを押したら run を実行する。keys の書き方は onHotkey と同じ */
export function useHotkey(keys: string, run: (event: KeyboardEvent) => void) {
  const latestKeys = computed(() => keys);
  const latestRun = computed(() => run);
  effect(() => onHotkey(latestKeys.value, (event) => latestRun.peek()(event)));
}

/**
 * ref の要素が画面に近づいたら onVisible を呼ぶ
 * @param isWatching 読み込み中と、読み込みに失敗したあとは false にする
 */
export function useVisible(
  ref: Ref,
  isWatching: ReadonlySignal<boolean>,
  onVisible: () => void,
  { root, margin }: { root?: Ref; margin?: number } = {},
) {
  const latest = computed(() => onVisible);
  effect(() => {
    if (!isWatching.value) return;
    return afterUpdate(() =>
      ref.current
        ? watchVisible(ref.current, () => latest.peek()(), { root: root?.current, margin })
        : undefined,
    );
  });
}

/**
 * いま読んでいる見出しの要素を、signal で返す
 * @param find 見出しを、ページに出てくる順に返す関数
 * @param options.key ページの内容が変わったときに変わる signal。変わると、見出しを探し直す
 */
export function useCurrentHeading(
  find: () => Iterable<HTMLElement>,
  { root, line, key }: { root?: Ref; line?: number; key?: ReadonlySignal<unknown> } = {},
) {
  const current = signal<HTMLElement | undefined>(undefined);
  const latest = computed(() => find);
  effect(() => {
    void key?.value;
    return afterUpdate(() => {
      current.value = undefined;
      return trackHeading(
        [...latest.peek()()],
        (heading) => {
          current.value = heading;
        },
        { root: root?.current, line },
      );
    });
  });
  return current as ReadonlySignal<HTMLElement | undefined>;
}
