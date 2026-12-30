/**
 * 処理が終わるまで、次の実行を受け付けない関数を作る。
 * 送信中かどうかを変数で持つので、画面に反映される前に続けて呼ばれても、1 回しか実行しない
 * @param onChange 送信中の表示を切り替えるために、始めと終わりに呼ぶ
 */
export function createSubmitGuard(onChange: (isPending: boolean) => void) {
  let isRunning = false;
  /**
   * task の結果を返す。受け付けなかった場合は undefined を返す。
   * task が失敗しても、次の実行を受け付ける。task の例外は、そのまま呼んだ側に返す
   */
  return async <T>(task: () => T): Promise<Awaited<T> | undefined> => {
    if (isRunning) return undefined;
    isRunning = true;
    try {
      onChange(true);
      return await task();
    } finally {
      isRunning = false;
      onChange(false);
    }
  };
}
