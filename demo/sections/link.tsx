import { useState } from "react";
import { Link } from "@design-css/react";
import { Item } from "../item";

export function LinkSection() {
  const [count, setCount] = useState(0);
  return (
    <section id="link">
      <h2>Link</h2>
      <Item title="標準">
        <p className="flush">
          お支払いの方法は、<Link href="#checkbox">ご利用ガイド</Link>を確認してください。
        </p>
      </Item>
      <Item title="文字の大きさ">
        <p
          className="flush"
          style={{ fontSize: "var(--ui-text-xs)", color: "var(--ui-color-fg-muted)" }}
        >
          登録すると、<Link href="#checkbox">利用規約</Link>に同意したものとみなされます。
        </p>
      </Item>
      <Item title="asChild（ルーターの Link）">
        <Link asChild className="router-link">
          <a href="#checkbox">請求書の一覧</a>
        </Link>
      </Item>
      <Item title="asChild（button）">
        <div className="row">
          <Link asChild>
            <button type="button" onClick={() => setCount(count + 1)}>
              認証コードを再送信
            </button>
          </Link>
          <Link asChild>
            <button type="button" disabled>
              認証コードを再送信（無効）
            </button>
          </Link>
          <span>
            送信した回数: <span data-testid="link-count">{count}</span>
          </span>
        </div>
      </Item>
    </section>
  );
}
