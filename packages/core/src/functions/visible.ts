export type WatchVisibleOptions = {
  /** スクロールする要素。ページ全体ではなく、一部だけがスクロールする場合に指定する */
  root?: HTMLElement | null;
  /** 見える手前の、この距離（px）で知らせる */
  margin?: number;
};

/**
 * 要素が画面に近づいたら onVisible を呼ぶ。返り値の関数で終了する。
 * 見えている間は、もう一度は呼ばない。続きを読み込んでもまだ見えている場合に備え、読み込みが終わるたびに始め直す
 */
export function watchVisible(
  element: HTMLElement,
  onVisible: () => void,
  { root, margin = 800 }: WatchVisibleOptions = {},
) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.at(-1)?.isIntersecting) onVisible();
    },
    { root, rootMargin: `${margin}px` },
  );
  observer.observe(element);
  return () => observer.disconnect();
}
