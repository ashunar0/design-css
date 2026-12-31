export type TrackHeadingOptions = {
  /** スクロールする要素。省略すると、ページ全体 */
  root?: HTMLElement | null;
  /** 上端からこの距離（px）までに来た見出しを、読み始めたものとみなす。固定したヘッダーの高さより大きくする */
  line?: number;
};

/**
 * いま読んでいる見出しを調べ、変わるたびに onChange を呼ぶ。最初に 1 回、そのときの見出しでも呼ぶ。
 * 返り値の関数で終了する
 * @param headings ページに出てくる順に並べた見出し
 */
export function trackHeading(
  headings: HTMLElement[],
  onChange: (heading: HTMLElement) => void,
  { root, line = 96 }: TrackHeadingOptions = {},
) {
  let current: HTMLElement | undefined;

  const update = () => {
    const top = root ? root.getBoundingClientRect().top + root.clientTop : 0;
    // 見出しに移動した直後は、位置に 1px 未満の端数が出る
    const passed = headings.filter(
      (heading) => heading.getBoundingClientRect().top - top <= line + 1,
    );
    const { scrollTop, clientHeight, scrollHeight } = root ?? document.documentElement;
    // 最後の見出しは、短いと上まで来ない。スクロールしない画面では、常に下端になるので除く
    const isAtEnd = scrollHeight - clientHeight > 1 && scrollTop + clientHeight >= scrollHeight - 2;
    const next = (isAtEnd ? headings : passed).at(-1) ?? headings[0];
    if (!next || next === current) return;
    current = next;
    onChange(next);
  };

  // 画像の読み込みなどで、スクロールせずに見出しの位置が変わる場合にも気づくため。
  // 範囲を下に大きく広げ、画面の下から基準の位置より上に一度に移った場合にも、範囲から出たと判定させる
  const observer = new IntersectionObserver(update, {
    root,
    rootMargin: `-${line}px 0px 1000000px 0px`,
    // 0 だけでは、見出しが基準の位置をまたいで止まったときに気づかない
    threshold: [0, 1],
  });
  for (const heading of headings) observer.observe(heading);
  const target = root ?? document;
  target.addEventListener("scroll", update, { passive: true });
  update();

  return () => {
    observer.disconnect();
    target.removeEventListener("scroll", update);
  };
}
