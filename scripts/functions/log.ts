declare global {
  interface Window {
    log: string[];
    /** 送信の処理を終わらせる */
    finish: (error?: string) => void;
    /** 読み込みの結果。確認スクリプトが変える */
    failNext: boolean;
    /** エラーにする欄の名前。確認スクリプトが変える */
    errors: string[];
  }
}
window.log = [];
export const add = (text: string) => void window.log.push(text);

/** finish を呼ぶまで終わらない処理 */
export const save = () => {
  add("save");
  return new Promise<void>((resolve, reject) => {
    window.finish = (error) => (error ? reject(new Error(error)) : resolve());
  });
};
/** 100ms 後に終わる処理 */
export const load = () =>
  new Promise<void>((resolve, reject) =>
    setTimeout(() => (window.failNext ? reject(new Error("失敗")) : resolve()), 100),
  );
