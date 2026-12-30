/** ブラウザの KeyboardEvent と、React の KeyboardEvent。React のない環境でも型を確認できるように、React の型は使わない */
type KeyEvent = { keyCode: number } & (
  | { isComposing: boolean }
  | { nativeEvent: { isComposing: boolean } }
);

/** 日本語入力の変換を操作しているキーか。Safari は、変換を確定する Enter で isComposing を false にし、keyCode を 229 にする */
export const isComposing = (event: KeyEvent) =>
  ("nativeEvent" in event ? event.nativeEvent : event).isComposing || event.keyCode === 229;
