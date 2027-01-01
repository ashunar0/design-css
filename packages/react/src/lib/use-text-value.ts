/**
 * 入力欄の props。使う側が変更を受け取っても値を変えなければ、入力した文字を元に戻す。
 * React は自分で戻すので、ここでは何もしない。Hono は戻さないので、packages/hono/src/lib/use-text-value.ts で戻す
 */
export const useTextValue = <P extends object>(props: P): P => props;

/**
 * <textarea> の props。React は、サーバーの HTML で値を中身の文字にし、そのまま引き継ぐので、ここでは何もしない。
 * Hono は属性にするので、packages/hono/src/lib/use-text-value.ts で中身に移す
 */
export const useTextareaProps = <P extends object>(props: P): P => props;
