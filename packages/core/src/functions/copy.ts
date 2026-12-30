export type CopyState = "idle" | "copied" | "failed";

async function write(text: string | Promise<string>) {
  if (typeof text === "string") return navigator.clipboard.writeText(text);
  // 取得を待ってから書き込むと、Safari と Firefox は、押してから時間が経ったコピーを拒否する
  const blob = text.then((value) => new Blob([value], { type: "text/plain" }));
  // 取得が終わる前にコピーを拒否されると、取得の失敗を受け取るところがなくなる
  blob.catch(() => {});
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}

/**
 * クリップボードにコピーし、結果を onChange で伝える。一定の時間が経つと "idle" に戻す
 * @param timeout 結果を表示する時間（ミリ秒）
 */
export function createCopy(onChange: (state: CopyState) => void, timeout = 1500) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** 最後に押したコピーの番号。前のコピーの結果が遅れて届いても、表示しない */
  let latest = 0;

  const resetLater = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      onChange("idle");
    }, timeout);
  };

  return {
    /** コピーできたかどうかを返す。取得してからコピーする場合は、Promise のまま渡す */
    async copy(text: string | Promise<string>) {
      const id = ++latest;
      // 書き込みを待つ間に前の表示が戻ると、「コピーしました」が一瞬消える。止めるだけにすると、取得に時間が
      // かかる間も前の表示が残り、もうコピーできたように見えるので、時間を数え直す
      if (timer !== undefined) resetLater();
      const isCopied = await write(text).then(
        () => true,
        () => false,
      );
      if (id !== latest) return isCopied;
      onChange(isCopied ? "copied" : "failed");
      resetLater();
      return isCopied;
    },
    /** 画面から消えるときに呼ぶ。呼んだあとに、もう一度使ってもよい */
    dispose() {
      latest++;
      clearTimeout(timer);
      timer = undefined;
    },
  };
}
