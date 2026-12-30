// Dialog の中の候補の一覧の位置。React には依存しない

/**
 * content が開くアニメーションを終えたら、中で開いている候補の位置を計算し直させる。返す関数でやめる。
 * アニメーションの途中で開くと、縮んだ状態のボタンに合わせた位置になり、終わったあとにずれる
 */
export function followLayer(content: HTMLElement) {
  const onEnd = (event: Event) => {
    // 候補の位置を決める Floating UI は、ボタンの外側の要素に届く scroll と resize で計算し直す。
    // scroll だと、中の Tooltip が閉じ、利用側の onScroll にも届く
    if (event.target === content) content.dispatchEvent(new Event("resize"));
  };
  content.addEventListener("transitionend", onEnd);
  return () => content.removeEventListener("transitionend", onEnd);
}
