// React にも Hono にも依存しない

/**
 * Zag.js の splitProps などで、部品の設定と、要素の属性に分ける。signal の値は、読まずにそのまま渡す。
 * React は、開発時だけ、読むと警告を出す key を props に足す。列挙されないが、Zag.js はそれも読むので、写して取り除いておく
 */
export const splitProps = <Props extends object, Result>(
  split: (props: Props) => Result,
  props: Props,
): Result => split({ ...props });
