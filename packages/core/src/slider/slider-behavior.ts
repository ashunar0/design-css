// Slider の値の計算。つまみが 2 つあるときの制限と、押した位置から近いつまみの割り当て

type Scale = { min: number; max: number };

/** 値の位置。min が 0、max が 1 */
export const toRatio = (value: number, { min, max }: Scale) =>
  max > min ? Math.min(Math.max((value - min) / (max - min), 0), 1) : 0;

/** index 番目のつまみを next に動かしたあとの値。隣のつまみは追い越さない */
export function moveThumb(values: readonly number[], index: number, next: number) {
  const low = values[index - 1] ?? -Infinity;
  const high = values[index + 1] ?? Infinity;
  const value = Math.max(Math.min(next, high), low);
  return values.map((current, i) => (i === index ? value : current));
}

/**
 * index 番目の input が受け持つ範囲（0〜1）。input は全体に重なっているので、隣のつまみとの真ん中で切る。
 * どこを押しても、近いほうのつまみが動く。端のつまみは、外側をすべて受け持つように、範囲をはみ出した値にする
 */
export function hitRatios(values: readonly number[], index: number, scale: Scale) {
  const middle = (a: number, b: number) =>
    (toRatio(values[a]!, scale) + toRatio(values[b]!, scale)) / 2;
  return {
    from: index > 0 ? middle(index - 1, index) : -1,
    to: index < values.length - 1 ? middle(index, index + 1) : 2,
  };
}

/**
 * ドラッグの終わりを 1 回だけ伝える。input の外で離しても届くように、document で待つ。
 * 標準の change は使わない。隣のつまみで止めて値を戻すと、Safari では発火しないことがあるため
 */
export function onDragEnd(run: () => void) {
  const end = () => {
    document.removeEventListener("pointerup", end);
    document.removeEventListener("pointercancel", end);
    run();
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
}
