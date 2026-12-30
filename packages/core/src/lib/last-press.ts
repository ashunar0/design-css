// 最後に押したボタン。React にも Hono にも依存しない。
// Safari は、クリックしたボタンやリンクにフォーカスを置かない。Dialog を open だけで開くと、
// どのボタンから開いたのかが、フォーカスからはわからない

// クリックしてもフォーカスされない要素。ほかの要素は Safari でもフォーカスされるので、覚えない
const CONTROLS = "button, a[href], input, select, textarea, summary, label";

let last: { event: MouseEvent; element: HTMLElement } | null = null;

// 何もない場所を押したときは、忘れる。ほかのブラウザでも、フォーカスがボタンから離れる
function onMouseDown(event: MouseEvent) {
  const pressed =
    event.target instanceof Element ? event.target.closest<HTMLElement>(CONTROLS) : null;
  const element = pressed instanceof HTMLLabelElement ? pressed.control : pressed;
  last = element && { event, element };
}

// 押したあとに、ほかの要素へフォーカスが移ったか、ほかの要素でキーを使ったら、忘れる。
// iPhone では、ボタンを押しても入力欄にフォーカスが残り、そのまま入力を続けられるので、キーも見る。
// Safari は、押したボタンの外側の要素にフォーカスを置くことがあるので、それは数えない
function forget({ target }: Event) {
  if (
    last &&
    target instanceof Element &&
    target !== document.body &&
    !target.contains(last.element)
  )
    last = null;
}

// 読み込んだときに始める。使う部品が、押したあとで初めて描かれることがあるため
if (typeof document !== "undefined") {
  window.addEventListener("mousedown", onMouseDown, true);
  window.addEventListener("focusin", forget, true);
  window.addEventListener("keydown", forget, true);
}

/** 最後に押したボタンなど。押したあとに、ほかの要素を使っていれば null */
export function lastPressed() {
  // mousedown を止めたボタンには、どのブラウザもフォーカスを置かない
  return last && !last.event.defaultPrevented ? last.element : null;
}
