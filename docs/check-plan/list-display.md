# 表示系・一覧系・そのほかのチェックの仕分け

- 今は 70 group・判定 376 件（ほかに、jsdom の 33 画面と `zag-hono-jsx` の 27 項目）。3 ブラウザと React・Hono で繰り返すので、1 回の実行で約 2,460 件になる
- 残すのは **103 件**。3 ブラウザの分を含めても、実行は 143 回になる
- 環境の内訳: Node 24、happy-dom 16、Chromium 40、3 ブラウザ 20、jsdom 3
- 消す主な理由
  - 同じ操作を `check-*.mjs`・`scripts/hono/parts/`・アイランドの 3 か所で確認している
  - 余白や幅などの見た目を、件数を分けて細かく確認している。画像の比較で見つかる
  - HTML の要素やブラウザがもともと持つ動作を確認している
- 担当したコンポーネントは、Zag.js を使っていない。動作はすべて自分たちで書いたものなので、フォーカスの移動と列の固定は厚めに残す
- 画像の比較（shoot）は CSS を変えたときと公開の前、`check:install` は公開の前に動かす

## 数え方

- 「今」は、ソースに書いてある `group` と判定の呼び出しの数。繰り返しは 1 回と数える
- 「残す数」は、Vitest の `test` の数。`test.each` は 1 件と数える。「各 1」は、React 版と Hono 版に 1 件ずつ
- 「3 ブラウザ」の 1 件は、実行では 3 回になる
- 判定は、1 つの `test` の中にまとめてよい。「エラーがない」は数えず、`tests/lib/setup.js` で全テストに適用する
- CSS だけの確認は、React 版で 1 回だけ行う。CSS は共通で、マークアップが同じことは HTML の比較で確認できる

| ファイル | group | 判定 | 1 回の実行（3 ブラウザの合計） |
|---|---|---|---|
| `check-list.mjs` | 9 | 42 | 154 |
| `check-table.mjs` | 3 | 13 | 210 |
| `check-parts.mjs` | 11 | 64 | 234 |
| `check-display.mjs` | 3 | 14 | 47 |
| `check-progress.mjs` | 7 | 29 | 108 |
| `check-screen.mjs` | 5 | 29 | 102 |
| `parts/` の 8 つ | 26 | 133 | 1,281 |
| `check-island.mjs` | 6 | 52 | 180 |
| `check-jsdom.mjs` | 33 画面 | 3 | 66（jsdom だけ） |
| `zag-hono-jsx` のテスト | - | 27 | 77 |

`check-list` と `check-parts` は結果のログがないので、ソースから計算した。`parts/` とアイランドは、Chromium の件数を 3 倍した。

## 仕分け

### Table

| コンポーネント | 今の確認 | 残す・まとめる・消す | 環境 | 理由 |
|---|---|---|---|---|
| Table | list「構造と並べ替え」、parts「並べ替えと選択」の並べ替え | まとめる 2 件（各 1）: Enter での並べ替え、`aria-sort`、並べ替えたあとのフォーカス、長押しで 1 回だけ | 3 ブラウザ | 基本の操作。長押しは過去の不具合（c7de97f） |
| Table | list「選択」、parts「並べ替えと選択」の選択 | まとめる 2 件（各 1）: 選択した行の印。並べ替えても選択が変わらない | chromium | 基本の操作 |
| Table | list「スクロール（390px）」、parts「はみ出したときのスクロール」 | まとめる 2 件（各 1）: はみ出したときだけフォーカスでき、名前が付く。収まると外れる | chromium | 自分たちで書いた動き。大きさの計測が必要 |
| Table | table「列の固定」、parts「列の固定」の前半 | まとめる 2 件（各 1）: 固定する列の数、横にスクロールしても動かない、境目の線 | 3 ブラウザ | 固定する位置は、計測した値と CSS で決まる。ブラウザごとの差が出やすい |
| Table | table「列の固定」の後半、parts「列の固定」の後半 | まとめる 2 件（各 1）: 列の幅が変わったときの位置、半分を超えると固定しない | chromium | 自分たちで書いた計算 |
| Table | parts「列の固定」の描き直し | 残す 2 件（各 1）: 描き直しても、計測した値が消えない | chromium | Hono は `style` を渡し直すと値を消す。コードで避けている |
| Table | list「見出しの固定」、table「列の固定」の併用 | まとめる 2 件（各 1）: `maxHeight` と列の固定を併用したときの重なり順 | chromium | 重なり順は本物のブラウザでしか確認できない |
| Table | table「固定した列とフォーカス（390px）」、parts「固定した列とフォーカス」 | まとめる 2 件（各 1）: フォーカスした要素が固定した列に隠れない。固定した列の中では表が動かない | 3 ブラウザ | 自分たちで書いた動き。フォーカスしたときのスクロールは、ブラウザによって違う |
| Table（CSS） | table「固定した列が透けない」8 通り | 減らす 1 件: 1 つのデザインの light で、2 つの種類と 3 つの状態を確認 | chromium | 重ね方の CSS は全デザインで同じ。今は 1 ブラウザで 48 回比べている |
| Table（CSS） | list「スクロール（390px）」の該当なし | 残す 1 件: 該当なしの文が、見えている範囲の中央にある | chromium | 計測した幅を使う CSS |
| Table（Hono） | parts「signal をそのまま渡す」 | まとめる 1 件: 行の選択と並べ替えで描き直さない | dom | 描き直しの回数だけを見る |
| Table | list「Tab の順番」、行と列の数、Checkbox の縦の位置、→ と End でのスクロール | 消す | - | HTML とブラウザの標準の動作。縦の位置は画像で見つかる |

### Pagination・Tag・Tabs・Steps

| コンポーネント | 今の確認 | 残す・まとめる・消す | 環境 | 理由 |
|---|---|---|---|---|
| Pagination | list「操作」の番号の並び | 移す 1 件: `getPages` の並び（全部表示、先頭側、中央、末尾側、隠れる番号が 1 つ） | node | DOM を使わない計算。今は 2 通りしか確認していない |
| Pagination | list「操作」、parts「操作」の前半 | まとめる 2 件（各 1）: 番号と「次へ」で移動、端でもフォーカスが残る、端で押しても動かない、長押しで 1 ページだけ | 3 ブラウザ | 基本の操作。端のフォーカスは自分たちで書いた動き |
| Pagination | parts「操作」の後半、「値と asChild」の値 | まとめる 2 件（各 1）: 件数が減ると最後のページになる、範囲、`setPage`、変更を断る | chromium | 自分たちで書いた動き |
| Pagination | list「リンク」、parts「値と asChild」 | まとめる 2 件（各 1）: `href`、端のリンク、`asChild`、`preventDefault` | chromium | 自分たちで書いた動き |
| Tag | list「外したあとのフォーカス」、parts「外したあとのフォーカス」 | まとめる 2 件（各 1）: 次、前、指定した要素の順に移る。長押しで 1 つだけ外す。クリックで外したあと | 3 ブラウザ | 基本の操作。クリックのあとのフォーカスは Safari だけ違う |
| Tag | parts「すぐに消えないとき」 | 残す 2 件（各 1） | chromium | サーバーの返事を待つ動き。自分たちで書いた |
| Tag | parts「最後の Tag を外したとき」 | 残す 2 件（各 1） | chromium | Group ごと消える場合も、自分たちで書いた |
| Tabs | parts「操作」 | まとめる 2 件（各 1）: クリックと矢印キー・Home・End、無効なタブは飛ばす、押したタブにフォーカス | 3 ブラウザ | 基本の操作。Safari のために補っている。試作（`tests/tabs`）を使う |
| Tabs | parts「値」 | まとめる 2 件（各 1）: 外から変える、断る、`preventDefault` | chromium | 値の受け渡し |
| Tabs | parts「縦の並びと手動の選択」 | 残す 2 件（各 1）: Alt と矢印キーで動かないことも含める | chromium | 自分たちで書いたキー操作 |
| Tabs | parts「増減」 | 残す 2 件（各 1）: 選択中のタブが消える、無効になる、選択がない | chromium | Tab で止まるタブを 1 つに保つ動き |
| Tabs | parts「操作」の結び付き | 移す 2 件（各 1）: タブと中身の `id` の結び付き | node（サーバーの HTML） | 属性だけなので、DOM が要らない |
| Tabs（Hono） | アイランド「signal をそのまま渡す」の Tabs | 残す 1 件 | dom | 描き直しの回数だけを見る。試作済み |
| Steps | progress「Steps」、parts「段階ごとの中身」 | まとめる 2 件（各 1）: 「次へ」、最後の段階、最初に戻るときのフォーカス | 3 ブラウザ | 対処を外すと、Chromium と WebKit でフォーカスが失われた |
| Steps | progress「Steps」の長い画面、parts「長い画面の下端」 | まとめる 2 件（各 1）: 段階の一覧が見える位置までスクロールする | chromium | 自分たちで書いた動き |
| Steps | progress「押して移動」、parts「押して移動」 | まとめる 2 件（各 1）: 移動、長押し、無効、取り消し、変更を断る | chromium | 自分たちで書いた動き |
| Steps | progress「Steps」の状態 | 移す 2 件（各 1）: `aria-current`、「完了」の文、押せない段階はボタンにしない | node（サーバーの HTML） | 属性と文だけ |
| Steps | parts「signal の段階」「サーバーで描いたあと」 | 消す | - | 同じ操作の 3 回目。signal は `direct.mjs`、サーバーの HTML からの開始はアイランドで確認する |

### Avatar・Progress・表示用のコンポーネント

| コンポーネント | 今の確認 | 残す・まとめる・消す | 環境 | 理由 |
|---|---|---|---|---|
| Avatar | parts「画像」、check-parts「Avatar」の画像 | まとめる 2 件（各 1）: 読み込み、失敗、差し替え、画像なし | chromium | 画像の読み込みは、本物のブラウザが必要 |
| Avatar | check-parts「Avatar」の文字と名前 | 移す 2 件（各 1）: 絵文字と「𠮷」の 1 文字目、`aria-hidden`、`aria-label` | node（サーバーの HTML） | 文字の切り出しと属性だけ |
| Progress | progress「Progress」の値 | 移す 2 件（各 1）: 範囲の外、0 / 0、小数、金額、`null`、名前 | node（サーバーの HTML） | 計算と属性だけ |
| Progress・Alert | display「短い書き方」、layout「短い書き方」 | まとめる 2 件（各 1）: 組み立てる書き方と同じ HTML | node（サーバーの HTML） | HTML の比較だけ |
| Progress | display「値」 | まとめる 2 件（各 1）: 値が変わったときの属性と幅、渡した `style` | dom | 属性だけ |
| Progress（CSS） | progress「動き」「視差効果を減らす設定」 | まとめる 1 件 | chromium | CSS の設定の切り替え |
| Breadcrumbs | display「Breadcrumbs」、parts「切り替え」 | 移す 2 件（各 1）: 現在のページ、リンク、`asChild` | node（サーバーの HTML） | 属性だけ |
| Timeline | display「Timeline」、parts「切り替え」 | 移す 2 件（各 1）: `aria-current`、丸を読み上げない | node（サーバーの HTML） | 属性だけ |
| Sidebar | check-parts「Sidebar」、layout「Sidebar と AppShell」 | 移す 2 件（各 1）: 一覧の名前、未読の説明、子が付けた `aria-current` | node（サーバーの HTML） | 属性だけ |
| Link・Card | check-parts「Link」「Actions と Card の配置」 | 移す 2 件（各 1）: `asChild` で、子の要素と `class` が残る | node（サーバーの HTML） | 属性だけ |
| IconButton | check-parts「IconButton」 | 移す 2 件（各 1）: 渡された `aria-label` より `label` を優先する | node（サーバーの HTML） | Zag.js が英語の名前を渡すため。ほかの項目は、Button・Menu・Toast のテストと重なる |
| Breadcrumbs・DescriptionList（CSS） | display の幅の確認 | まとめる 1 件: 狭い幅で折り返し、はみ出さない | chromium | 折り返しは画像で見落としやすい |
| Timeline（CSS） | display「Timeline」の線 | 残す 1 件: 丸と丸の間に線を引く | chromium | 位置を計算する CSS |
| AppShell（CSS） | check-parts「AppShell」「Sidebar」の省略 | まとめる 1 件: 本文だけがスクロールする。狭い画面で右の欄に切り替わる。長い名前で列が広がらない | chromium | 自分たちで書いたレイアウト |
| ハイコントラスト表示（CSS） | display の 2 か所、progress「ハイコントラスト表示」「Steps のハイコントラスト表示」 | まとめる 1 件: Breadcrumbs・Timeline・Progress・Steps を 1 画面で確認 | chromium | 背景の色で描いた印は、対応を忘れると見えなくなる |
| Button（CSS） | check-parts「Button の幅」 | 残す 1 件 | chromium | 過去の不具合（79d648c） |
| ページ全体の CSS | check-parts「page.css のフォーカスの枠」 | 残す 1 件 | 3 ブラウザ | 過去の不具合。Firefox だけ、Tailwind CSS の指定と重なる |
| 全コンポーネント | `check-hono-parts.mjs` の「枠がブラウザの標準のままの部品がない」 | 残す 1 件: React 版だけ | 3 ブラウザ | 過去の不具合（d38c81c）。`:focus-visible` の書き忘れを見つける |
| Alert・Badge・Link | layout「Link と Alert」 | 消す | - | 標準の動作か、`direct.mjs` と重なる |
| 表示用のコンポーネント全般 | 大きさ、寄せる向き、下線、書体、間隔 | 消す | - | 画像で見つかる |

### 見本の画面と jsdom

| コンポーネント | 今の確認 | 残す・まとめる・消す | 環境 | 理由 |
|---|---|---|---|---|
| 見本の画面 | screen「絞り込みから編集と保存まで」 | 残す 1 件: キーボードだけで、絞り込み、編集、エラー、保存まで進む | 3 ブラウザ | 複数のコンポーネントを組み合わせて確認するのは、ここだけ |
| 見本の画面 | screen「行が消えたとき」「削除と取り消し」「選択と一括操作」「該当なし」 | 消す | - | 見本の画面のコードの確認が中心。フォーカスの戻り先は Dialog、該当なしは Table で確認する |
| 確認画面 | shoot の、横のはみ出しとエラーの確認 | 移す 1 件: 390px で開いて、横にはみ出さず、警告が出ない | chromium | 画像を撮らないときも確認できる |
| jsdom での表示 | jsdom の 33 画面 | 減らす 3 件: 確認画面の全体、見本の画面、Toast | 別の方法（jsdom） | 過去の不具合（5f440aa）。残りの 30 画面は、すべて「確認画面の全体」に含まれる |

### Hono 版の土台

| コンポーネント | 今の確認 | 残す・まとめる・消す | 環境 | 理由 |
|---|---|---|---|---|
| HTML の比較 | `parts/` の「サーバーで描いた HTML が同じ」 | まとめる 1 件: すべての見本を 1 つのテストで比べる | node（サーバーの HTML） | 変換の確認。ブラウザが要らない |
| HTML の比較 | `parts/` の「表示」と「ブラウザで描いた DOM が同じ」 | 消す | - | サーバーの HTML の比較と、基本の操作のテストで足りる |
| アイランド | 「signal で動かす」 | 残す 1 件: サーバーの HTML から始めて、Dialog で入力と保存をする | 3 ブラウザ | サーバーの HTML からの開始は、Hono 版の土台 |
| アイランド | 「JS が届く前の操作」 | 残す 1 件 | 3 ブラウザ | ブラウザによって結果が違う |
| アイランド | 「signal をそのまま渡す」「Menu と Combobox に signal をそのまま渡す」 | 減らす 3 件: Select・Menu・Combobox の値を外から変えても、描き直さない | dom | 描き直しの回数だけを見る。開閉とキー操作は、それぞれのテストで確認する |
| アイランド | 「signal で Tabs・Tag・Pagination・Progress を動かす」「signal で Select を動かす」 | 消す | - | コンポーネントごとのテストと重なる |
| `zag-hono-jsx` | 11 個の単体テストのうち 9 個 | 残す 9 件 | dom | signal の動きと描き直しの回数 |
| `zag-hono-jsx` | 「属性の書き換え」 | 残す 1 件 | chromium | `style` の文字列は、happy-dom だと本物と違う可能性がある |
| `zag-hono-jsx` | 「変換と合成」、サーバーの HTML | 残す 2 件 | node | DOM が要らない |
| `zag-hono-jsx` | 例（Select）の 13 項目 | まとめる 1 件 | 3 ブラウザ | 単独でも公開しているので、動く例を 1 つ残す |
| `count-renders.mjs` | 操作ごとの描き直しの回数を表示する | 消す | - | 合否がない計測用。dom のテストで代わりになる |
| `compare-html.mjs` | 操作の途中の HTML の比較 | 消す | - | 使っているのは Toast と DatePicker だけ。2 つを Vitest に移したあとに消す |

## ほかの担当に移すもの

この一覧の数には含めていない。移す先に同じ確認がないものは、消す前に追加が必要。

| 今の場所 | 移す先 | 移す先に足りない確認 |
|---|---|---|
| check-parts「PasswordInput の表示の切り替え」「PasswordInput の状態」 | フォーム系の PasswordInput | 無効なときにボタンも押せないこと、Field の説明とエラーの結び付き |
| check-parts「Popover の anchor」 | 重ねて表示する系の Popover | **基準のボタンが隠れても表示したままにすること**（過去の不具合 79d648c。Chromium だけで起きた） |
| check-list「Combobox の Tag」 | フォーム系の Combobox | 外したあとに一覧が開かないこと |

## 数秒で終わるチェックの重なり

どれもそのまま残す。

| 組み合わせ | 重なり | 判断 |
|---|---|---|
| `check:readme` と `check:install` | README の例の型を、両方で確認する | 残す。前者は手元のソース、後者は公開するファイルが対象 |
| `check:deps` と、`check-hono-parts.mjs` の「ビルドに含まれるパッケージ」 | Hono 版に余計な依存がないこと | 後者を消す。`check:deps` と `check:install`（「react なし」）で見つかる |
| `check:hono` と HTML の比較 | React 版と Hono 版が合っていること | 残す。前者は生成し忘れ、後者は変換の誤りを見つける |
| `check:css` と `check:entries` | なし | 残す。前者は値の書き方とコントラスト比、後者は読み込む順番と漏れ |

## 時間のかかるチェックの実行時期

### 画像の比較（shoot）

今は 336 枚を撮影するだけで、前の画像とは比べていない。過去の記録では 31〜50 秒かかる。

- **普段のテストと GitHub Actions には入れない。** 文字の描き方が OS で違い、基準の画像をコミットすると管理の手間が増える
- **動かすとき**: `packages/styles/`・`designs/`・コンポーネントのマークアップを変えたときと、npm に公開する前
- **比べ方**: 変更前のコミットと変更後で撮影し、違いのある画像だけを表示する機能を足す。今は 336 枚を目で見る必要がある
- **枚数**: `hisui` と `kohaku` の CSS をそれぞれのリポジトリに移したら、`template` と `sample` だけにする。枚数は半分の 168 枚になる

### check:install

4 つのパッケージマネージャーで、4 つのパッケージをインストールしてビルドする。npm との通信がある。

- **npm に公開する前**: 4 つとも動かす。`docs/release.md` の手順に入っているので、変更は要らない
- **`packages/*/package.json` か `scripts/build-packages.mjs` を変えたとき**: `pnpm check:install npm` で、npm だけを動かす
- **普段のテストには入れない。** 依存の書き忘れは `check:deps`、README の例の型は `check:readme` で見つかる

## 判断に迷ったもの

1. **固定した列が透けない確認を、1 つのデザインに減らすこと。** `design.css` の面の色に半透明の値を書くと透けるが、1 つのデザインでは見つからない。必要なら、`check:css` で半透明の値を禁止するほうが速い
2. **「ブラウザで描いた DOM が同じ」を消すこと。** サーバーの HTML は同じで、ブラウザで描いたときだけ違う不具合は、操作のテストで触れた部分しか見つからない
3. **見本の画面を 1 件にすること。** 一括操作のあとのフォーカスなど、組み合わせで起きる不具合を見つける機会が減る
4. **`direct.mjs` の担当。** Pagination・Steps・Avatar・Progress・Sidebar・Timeline に signal を渡す確認がある。担当が決まっていないので、この一覧の数には含めていない。dom に移し、1 コンポーネント 1 件にする案
5. **ハイコントラスト表示と、動きを減らす設定。** Vitest には切り替える機能が見当たらない。Playwright の `emulateMedia` を呼ぶコマンドを `tests/lib/commands.ts` に足す前提で、chromium に置いた。試していない
6. **jsdom を残すこと。** happy-dom に置き換えると、jsdom にない機能を呼んで失敗する不具合を見つけられない可能性がある。使う側のテストは jsdom が多いとみて残した
