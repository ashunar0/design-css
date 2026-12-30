/** RadioGroup のように、囲む要素に aria-invalid が付くとき、中でフォーカスできるもの */
const FOCUSABLE =
  'input:enabled:not([type="hidden"]), textarea:enabled, select:enabled, button:enabled, [tabindex="0"]';

/** 画面への反映が遅れたときに、移り直す時間 */
const WATCH_MS = 1000;

/**
 * 画面の更新を待つ。React は、await のあとの setState を、すぐには画面に反映しない。
 * 待たずに探すと、直した欄に前回のエラーが残っていて、そこに移ってしまう。
 * React と同じ MessageChannel を使う。setTimeout は、Safari の負荷が高いときに React の更新より先に動く
 */
const afterRender = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => {
        port1.close();
        resolve();
      };
      port2.postMessage(null);
    }),
  );

function findTarget(element: HTMLElement) {
  if (element.closest('[aria-hidden="true"], [inert]')) return;
  if (element.matches(":disabled") || !element.checkVisibility()) return;
  if (element.tabIndex >= 0) return element;
  return (
    element.querySelector<HTMLElement>("input:checked:enabled") ??
    element.querySelector<HTMLElement>(FOCUSABLE) ??
    undefined
  );
}

function scrollToField(element: HTMLElement) {
  const labelId = element.getAttribute("aria-labelledby")?.split(" ")[0];
  const label =
    (element as HTMLInputElement).labels?.[0] ??
    (labelId && element.ownerDocument.getElementById(labelId));
  const field = element.closest('[data-scope="field"][data-part="root"]');
  // 動かさずに移る。滑らかに動かすと、2 回目の位置の計算がずれる。
  // 欄が画面より高いときは、ラベルが見えることを優先するので、ラベルを後にする
  for (const target of [field ?? element, label])
    if (target)
      target.scrollIntoView({
        behavior: "instant",
        block: "nearest",
        inline: "nearest",
      });
}

/**
 * エラーのある最初の欄にフォーカスを移し、ラベルも見える位置までスクロールする。
 * エラーの state を更新した直後に呼ぶ。エラーの欄がなければ何もしない。
 * 欄は aria-invalid="true" で探すので、検証の方法は問わない
 * @param container form や、欄を囲む要素
 */
export function focusFirstInvalid(container: HTMLElement | null | undefined) {
  if (!container) return;
  let current: HTMLElement | undefined;
  const move = () => {
    const target = [...container.querySelectorAll<HTMLElement>('[aria-invalid="true"]')]
      .map(findTarget)
      .find(Boolean);
    if (!target || target === current) return;
    current = target;
    // ボタンのクリックで送信したときも、フォーカスの輪を表示する
    target.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    scrollToField(target);
  };

  // ほかの更新が重なると、待っても反映が間に合わないことがある。エラーの欄が変わったら移り直す。
  // 利用者が操作を始めたら、入力の途中で移らないようにやめる
  const observer = new MutationObserver(move);
  const stop = new AbortController();
  stop.signal.addEventListener("abort", () => observer.disconnect());
  for (const type of ["keydown", "pointerdown", "input"])
    container.ownerDocument.addEventListener(type, () => stop.abort(), {
      capture: true,
      signal: stop.signal,
    });
  void afterRender().then(() => {
    if (stop.signal.aborted) return;
    move();
    observer.observe(container, {
      subtree: true,
      childList: true,
      attributeFilter: ["aria-invalid"],
    });
    setTimeout(() => stop.abort(), WATCH_MS);
  });
}
