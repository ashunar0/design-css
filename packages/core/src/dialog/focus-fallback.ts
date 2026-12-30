// 閉じたあとの、フォーカスの移し先。React には依存しない

/**
 * button にフォーカスがある間に、button がなくなるか無効になったら、代わりの要素にフォーカスを移す。
 * 削除に成功してから Dialog を閉じ、一覧を取得し直して行が消えるまでに、時間がかかることがあるため。
 * 使う人がフォーカスを移したら終わる。返す関数でもやめる
 */
export function watchLostButton(
  button: HTMLElement,
  fallback: () => HTMLElement | null | undefined,
) {
  const isLost = () => !button.isConnected || button.matches(":disabled");
  const stop = () => {
    observer.disconnect();
    button.removeEventListener("blur", onBlur);
  };
  const observer = new MutationObserver(() => {
    if (!isLost()) return;
    stop();
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === button) fallback()?.focus();
  });
  // button が消えたときも blur が届くブラウザがあるので、消えたかどうかが決まってから調べる。
  // 別のウィンドウに移ったときは、activeElement が button のまま変わらない
  const onBlur = () =>
    setTimeout(() => {
      if (!isLost() && document.activeElement !== button) stop();
    });
  button.addEventListener("blur", onBlur);
  observer.observe(document, {
    subtree: true,
    childList: true,
    attributeFilter: ["disabled"],
  });
  return stop;
}
