// フォームの部品のテストで使う、共通の見本
import * as jsx from "#jsx";

// 属性の名前は、React 版と Hono 版で違う
const isReact = "Component" in jsx;
export const readOnly = (value) => (isReact ? { readOnly: value } : { readonly: value });
export const autoComplete = (value) =>
  isReact ? { autoComplete: value } : { autocomplete: value };

/** 送信した内容を output に表示するフォーム */
export function Form({ children, ...props }) {
  const [sent, setSent] = jsx.useState("");
  return (
    <form
      {...props}
      onSubmit={(event) => {
        event.preventDefault();
        setSent([...new FormData(event.currentTarget)].map((pair) => pair.join("=")).join("&"));
      }}
    >
      {children}
      <button type="submit">送信</button>
      <button type="reset">リセット</button>
      <output data-testid="sent">{sent}</output>
    </form>
  );
}
/** 最後に送信した内容 */
export const sent = () => document.querySelector('[data-testid="sent"]').textContent;
