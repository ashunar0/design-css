# 開閉するコンポーネントのチェックの仕分け

- 今は 91 group・判定 494 件。3 ブラウザと React・Hono で繰り返すので、1 回の実行で約 6,390 件になる
- 残すのは **131 件**。1 つのテストで条件を変えて繰り返す分まで数えると 231 件、3 ブラウザの分も含めると、実行は 337 回になる
- 環境の内訳: Node 10、happy-dom 1、Chromium 80、Chromium と WebKit 2、3 ブラウザ 38
- 今の group の扱い: そのまま残す 13、まとめる 72、消す 6
- 減らせる主な理由
  - `open` の渡し方 4 通りの総当たりと一覧の位置（`open-state`）だけで、実行の 4 割を超える。大部分は、土台の数件のテストに置き換えられる
  - 同じ操作を、個別のチェックと `scripts/hono/parts/` の両方で確認している
  - 矢印キーでの移動や通知の上限など、Zag.js の動作を確認している
- フォーカスの戻り先とダブルクリックは自分たちで書いた動きで、不具合も多かったので、厚めに残す

## 数え方

- 「今」の group と判定は、ソースに書いてある呼び出しの数。繰り返しは 1 回と数え、「エラーがない」と、描き直しを調べる `renders` は含めない
- 残す数は、Vitest の `test` の数。`test.each` は 1 件と数え、中の件数は「内容」の列に書いた。React 版と Hono 版は別に数える
- 「共通」は、`packages/core` の関数を直接呼ぶテスト。1 回だけ動かす
- React 版と Hono 版は別物として扱い、細かい条件も両方で動かす。同じテストのファイルが両方で動くので、書く量は変わらない。片方だけにするのは次の場合
  - CSS だけの確認（P7、O12、X1〜X3）は、React 版だけ
  - React の仕組みが原因の F5 と Y1 は、React 版だけ
  - Hono の仕組みが原因の D6・O11・S2・S3 は、Hono 版だけ。N9 の React 版は `check-errors.mjs` にある

| ファイル | group | 判定 | 1 回の実行（3 ブラウザの合計） |
|---|---|---|---|
| `check-dialog.mjs` | 7 | 47 | 198 |
| `check-press.mjs` | 9 | 36 | 148 |
| `check-functions.mjs` | 13 | 49 | 352 |
| `check-touch.mjs` | 3 | 11 | 90 |
| `check-parts.mjs` の「Popover の anchor」 | 1 | 7 | 33 |
| `parts/dialog.mjs` | 11 | 59 | 552 |
| `parts/direct.mjs` | 5 | 33 | 243 |
| `parts/keys.mjs` | 1 | 3 | 111 |
| `parts/menu.mjs` | 10 | 60 | 570 |
| `parts/open-state.mjs` | 6 | 10 | 2,762 |
| `parts/popover.mjs` | 8 | 55 | 420 |
| `parts/toast.mjs` | 12 | 85 | 615 |
| `parts/tooltip.mjs` | 5 | 39 | 297 |
| 合計 | 91 | 494 | 6,391 |

実行の件数は最後の結果のログから数えた。`check-touch` と「Popover の anchor」はログがないので、ソースから計算した。

## 仕分け

「今の判定」は、Chromium で 1 回動かしたときの件数。`parts/` は React と Hono の合計。「移す先」の番号は、次の節の表に対応する。

| コンポーネント（元のファイル） | 今の確認（group） | 今の判定 | 判断 | 移す先 | 環境 | 理由 |
|---|---|---|---|---|---|---|
| `check-dialog.mjs` | コメントとメモの Dialog | 16 | まとめる | D1、D3、D7 | 3 ブラウザ、chromium | 同じ操作を 2 回している。送信した値は見本のコードの確認 |
| `check-dialog.mjs` | 閉じたあとのフォーカス | 6 | まとめる | F4、F7 | 3 ブラウザ | 5 つの判定を、消える場合、動かさない場合、押したボタンの場所の 3 件にする |
| `check-dialog.mjs` | open だけで開いた Dialog を閉じたあとのフォーカス | 29 | まとめる | F1、F2、F3、F5、F6、D5、P6 | 3 ブラウザ、chromium | 1 つの group に 28 個の判定が続き、途中で失敗すると残りを確認できない |
| `check-dialog.mjs` | 押してもフォーカスが動かないブラウザ | 3 | まとめる | F3 | 3 ブラウザ | 通信のあとで開く場合の 1 件にする |
| `check-dialog.mjs` | 閉じるアニメーション | 4 | 残す | D3 | chromium | — |
| `check-dialog.mjs` | 動きを減らす設定 | 2 | 消す | — | — | アニメーションがない場合の処理は、ほかのテストでも通る |
| `check-dialog.mjs` | Toast の位置（2 つの幅） | 6 | まとめる | O12 | chromium | 幅による違いはない。標準の 16px は Zag.js に渡す値 |
| `check-press.mjs` | ボタンの長押し | 3 | 残す | K1、K2 | chromium、node | — |
| `check-press.mjs` | Dialog と Popover | 8 | まとめる | K3 | chromium | コンポーネントを並べた 1 つの表にする |
| `check-press.mjs` | ダブルクリック | 5 | 残す | K5 | 3 ブラウザ | 間隔は 1 種類でよい。境目は K6 で確認する |
| `check-press.mjs` | 処理が詰まっているときのダブルクリック | 4 | まとめる | K6 | chromium | 負荷で間隔がずれ、最後のログでも 1 件失敗した。時刻を指定して送れば毎回同じ結果になる |
| `check-press.mjs` | 押している間に開く Dialog | 14 | まとめる | K6、K7 | chromium | 右ボタンと、閉じ直す確認は消す。html が対象の場合も、最後のログで失敗した |
| `check-press.mjs` | Menu と Select | 6 | まとめる | K3 | chromium | — |
| `check-press.mjs` | 開いた直後のキー | 8 | 残す | K4 | chromium | コンポーネントごとに 1 件にする |
| `check-press.mjs` | Combobox | 2 | まとめる | K3 | chromium | — |
| `check-press.mjs` | Tag | 2 | まとめる | K1 | chromium | — |
| `check-functions.mjs` | 含まれるファイル（group の外の判定） | 3 | まとめる | N5 | node | — |
| `check-functions.mjs` | コピー | 12 | まとめる | N1、N10 | node、chromium | 時間の計算は node に移す |
| `check-functions.mjs` | 書き込みに時間がかかるコピー | 6 | まとめる | N1 | node | タイマーを差し替えれば、負荷でやり直す処理が要らない |
| `check-functions.mjs` | 時間のかかる取得のあとのコピー | 6 | 残す | N8 | 3 ブラウザ | 関数は共通なので、React と Hono で繰り返さない |
| `check-functions.mjs` | 二重送信 | 18 | まとめる | N2、N10 | node、chromium | — |
| `check-functions.mjs` | 離脱の警告 | 8 | まとめる | N10 | chromium | 確認の表示はブラウザの動作。`beforeunload` を止めたかどうかで確認する |
| `check-functions.mjs` | エラーの欄への移動（通常と高負荷） | 12 | まとめる | N9 | 3 ブラウザ | React と高負荷は `check-errors.mjs` に寄せる |
| `check-functions.mjs` | ショートカット | 28 | まとめる | N6、N10 | chromium | 判定は共通の関数にあるので、React と Hono で繰り返さない |
| `check-functions.mjs` | 見出し | 10 | まとめる | N7、N11 | chromium | — |
| `check-functions.mjs` | 続きの読み込み | 8 | まとめる | N11 | chromium | — |
| `check-functions.mjs` | 保存 | 3 | まとめる | N3 | node | sandbox の中の例外と容量の上限は、ブラウザの動作 |
| `check-functions.mjs` | ページ全体の見出し | 2 | 残す | N7 | chromium | — |
| `check-functions.mjs` | 変換中の判定と、読み込む場所 | 2 | まとめる | N4 | node | 同じ関数かどうかは、型とビルドでわかる |
| `check-functions.mjs` | ショートカットの書き間違い | 2 | まとめる | N6 | chromium | — |
| `check-touch.mjs` | タッチ端末の入力欄（3 デザイン） | 24 | まとめる | X1、X2 | chromium | 16px にする CSS は、デザインによらず共通 |
| `check-touch.mjs` | パソコン（3 デザイン） | 12 | まとめる | X3 | chromium | `sample` は確認用のデザインなので消す |
| `check-touch.mjs` | 自動修正 | 2 | 残す | X4 | node | — |
| `check-parts.mjs` | Popover の anchor | 11 | まとめる | P5、P6、P7 | chromium、3 ブラウザ | `parts/popover.mjs` と重なるので、こちらに寄せる。隠れた場合の確認だけは、ほかにない |
| `parts/dialog.mjs` | 表示と、React 版との HTML の比較 | 12 | 消す | — | — | HTML の比較は、`list-display.md` の「すべての見本を 1 つのテストで比べる」に含まれる |
| `parts/dialog.mjs` | コメントとメモの Dialog | 52 | まとめる | D1、D2、D3、D8 | 3 ブラウザ、chromium | React の分は `check-dialog.mjs` と重なる |
| `parts/dialog.mjs` | 閉じたあとのフォーカス | 12 | まとめる | F4 | 3 ブラウザ | `check-dialog.mjs` と重なる |
| `parts/dialog.mjs` | 閉じるアニメーション | 10 | 残す | D3 | chromium | — |
| `parts/dialog.mjs` | 動きを減らす設定 | 4 | 消す | — | — | `check-dialog.mjs` と同じ |
| `parts/dialog.mjs` | 長押し | 6 | 残す | K1 | chromium | 処理中のボタンは B1 に移す |
| `parts/dialog.mjs` | 長押しと Dialog | 14 | まとめる | K3 | chromium | `check-press.mjs` と重なる |
| `parts/dialog.mjs` | ダブルクリック | 6 | まとめる | K5 | 3 ブラウザ | `check-press.mjs` と重なる |
| `parts/dialog.mjs` | 値で開閉する Dialog | 26 | まとめる | D5、D6 | chromium | エラーと補足文の説明は、Field の担当に寄せる |
| `parts/dialog.mjs` | 後ろに要素が続く Dialog | 6 | まとめる | D6 | chromium | Hono の不具合なので、React では確認しない |
| `parts/dialog.mjs` | 変更を断る | 8 | まとめる | D4 | chromium | 入力欄で断る場合は、入力欄の担当に寄せる |
| `parts/dialog.mjs` | signal をそのまま渡す | 28 | まとめる | D4、S3 | chromium | React では、ふつうの値を渡すのと同じ |
| `parts/direct.mjs` | Button の loading と disabled | 21 | まとめる | B1、S2 | chromium、dom | — |
| `parts/direct.mjs` | Pagination の page と count | 15 | まとめる | S2 | dom | 操作は `pagination.mjs` に寄せる |
| `parts/direct.mjs` | 表示の部品 | 25 | まとめる | S2 | dom | 値ごとの表示は `display.mjs` と `avatar.mjs` に寄せる |
| `parts/direct.mjs` | Steps の step | 9 | まとめる | S2 | dom | 操作は `steps.mjs` に寄せる |
| `parts/direct.mjs` | FileUpload の acceptedFiles | 11 | まとめる | S2 | dom | 操作は `file-upload.mjs` に寄せる |
| `parts/keys.mjs` | 表示と、React 版との HTML の比較 | 28 | まとめる | Y1 | node | 警告が出ないことだけを残す |
| `parts/keys.mjs` | key を付けた項目に渡した値 | 9 | まとめる | S2 | dom | — |
| `parts/menu.mjs` | 表示と、React 版との HTML の比較 | 8 | 消す | — | — | `parts/dialog.mjs` と同じ |
| `parts/menu.mjs` | Menu の開閉 | 20 | まとめる | M1 | 3 ブラウザ | 開閉の回数と外側のクリックは Zag.js の動作 |
| `parts/menu.mjs` | Menu のキーボード | 26 | まとめる | M1、K3 | 3 ブラウザ、chromium | Home、End、文字での移動は Zag.js の動作 |
| `parts/menu.mjs` | Menu の選択 | 16 | まとめる | M1、M4 | 3 ブラウザ、chromium | — |
| `parts/menu.mjs` | 入れ子の Menu | 34 | まとめる | M2 | 3 ブラウザ | 3 段目の開閉は Zag.js の動作 |
| `parts/menu.mjs` | 入れ子の Menu をマウスで開く | 14 | 消す | — | — | Zag.js の動作。M5 で、マウスで開く操作も通る |
| `parts/menu.mjs` | 入れ子の Menu の最初の位置 | 12 | 残す | M5 | chromium | — |
| `parts/menu.mjs` | 入れ子の Menu を、動かしてから開き直す | 16 | まとめる | Z1 | chromium | 前の位置を消す処理は、どの一覧でも同じ |
| `parts/menu.mjs` | Menu のチェックとラジオ | 10 | 残す | M3 | chromium | — |
| `parts/menu.mjs` | Menu と Dialog | 18 | まとめる | F2、L1 | 3 ブラウザ、chromium | — |
| `parts/menu.mjs` | Menu の値を持つ | 16 | 消す | — | — | `open` を渡す場合と `lazyMount` は、土台のテストに移す |
| `parts/open-state.mjs` | `open` の渡し方 4 通り × 離れ方（6 コンポーネント） | 760 | まとめる | C1、C3、D4、P4 | chromium、chromium と webkit | 次の節で説明する |
| `parts/open-state.mjs` | Combobox: 欄の中のボタンへの Tab | 18 | 残す | C2 | chromium | 渡し方は 1 通りにする |
| `parts/open-state.mjs` | 一覧の位置: 開き直す | 72 | まとめる | Z1 | chromium | 4 つとも `use-top-layer.ts` を使う |
| `parts/open-state.mjs` | 一覧の位置: defaultOpen | 12 | まとめる | Z2 | chromium | — |
| `parts/open-state.mjs` | 一覧の位置: open | 24 | まとめる | Z2 | chromium | — |
| `parts/open-state.mjs` | 一覧の位置: Dialog と Popover の中 | 80 | まとめる | Z3 | chromium | 位置の計算は Zag.js。自作の処理はアニメーションのあとの計算し直しだけ |
| `parts/popover.mjs` | 表示と、React 版との HTML の比較 | 4 | 消す | — | — | `parts/dialog.mjs` と同じ |
| `parts/popover.mjs` | 開閉とフォーカス | 24 | まとめる | P1、P2、P5 | 3 ブラウザ、chromium | — |
| `parts/popover.mjs` | フォーカスの移動 | 14 | まとめる | P3 | 3 ブラウザ | `onBlur` の回数は、変換のテストに移す |
| `parts/popover.mjs` | 長押し | 6 | まとめる | K3 | chromium | — |
| `parts/popover.mjs` | 閉じるのを断る | 10 | 残す | P4 | chromium | — |
| `parts/popover.mjs` | 開いている間だけ描画する Popover | 26 | まとめる | P6、F2 | 3 ブラウザ | `check-parts.mjs` の「Popover の anchor」とも重なる |
| `parts/popover.mjs` | Dialog との組み合わせ | 16 | まとめる | F2、L1 | 3 ブラウザ、chromium | — |
| `parts/popover.mjs` | signal をそのまま渡す | 24 | まとめる | P4、S3 | chromium | — |
| `parts/popover.mjs` | 中に Menu と Combobox を置く | 16 | まとめる | L1 | chromium | — |
| `parts/toast.mjs` | 表示と、React 版との HTML の比較 | 4 | 消す | — | — | `parts/dialog.mjs` と同じ |
| `parts/toast.mjs` | 種類と名前 | 24 | まとめる | O1、O4 | chromium | 6 種類の属性は Zag.js に渡した値が返るだけ |
| `parts/toast.mjs` | 更新と上限 | 28 | まとめる | O4 | chromium | 3 つまでの上限、並び順、間隔は Zag.js の動作 |
| `parts/toast.mjs` | 表示時間 | 22 | まとめる | O2 | chromium | マウスとフォーカスで止まるのは Zag.js の動作 |
| `parts/toast.mjs` | 処理中から完了 | 16 | 消す | — | — | `promise` は Zag.js の動作 |
| `parts/toast.mjs` | ボタンと、閉じたあとのフォーカス | 22 | 消す | — | — | Alt+T と、次の通知への移動は Zag.js の動作 |
| `parts/toast.mjs` | Dialog の中 | 24 | まとめる | O3、O8 | 3 ブラウザ、chromium | — |
| `parts/toast.mjs` | Dialog の開閉と重なる通知 | 16 | まとめる | O5、O6、O7 | 3 ブラウザ、chromium | — |
| `parts/toast.mjs` | 親の描き直し | 8 | まとめる | S3 | chromium | 名前の変更だけを確認する |
| `parts/toast.mjs` | signal のまま渡した名前 | 9 | まとめる | S3 | chromium | — |
| `parts/toast.mjs` | 表示する前と、外したあと | 12 | まとめる | O9 | chromium | — |
| `parts/toast.mjs` | 題名などに渡した要素 | 12 | まとめる | O11 | chromium | React では起きない |
| `parts/toast.mjs` | サーバーの HTML から | 8 | まとめる | O10 | node | サーバーの HTML から動かす処理は、アイランドのテストで確認する |
| `parts/tooltip.mjs` | 表示と、React 版との HTML の比較 | 4 | 消す | — | — | `parts/dialog.mjs` と同じ |
| `parts/tooltip.mjs` | マウス | 32 | まとめる | T1、T3、T4、T5 | chromium | — |
| `parts/tooltip.mjs` | フォーカス | 16 | まとめる | T2 | 3 ブラウザ | `onFocus` の回数は、変換のテストに移す |
| `parts/tooltip.mjs` | タッチと無効 | 10 | まとめる | T4 | chromium | — |
| `parts/tooltip.mjs` | Dialog と Popover | 14 | まとめる | L1、T2 | chromium、3 ブラウザ | — |
| `parts/tooltip.mjs` | signal をそのまま渡す | 23 | まとめる | S3 | chromium | — |

## 残すテスト

| 番号 | 対象 | 内容 | React | Hono | 共通 | 環境 | 残す理由 |
|---|---|---|---|---|---|---|---|
| D1 | Dialog | 開くと最初の欄にフォーカスが移り、× で閉じるとボタンに戻る | 1 | 1 | — | 3 ブラウザ | 基本の操作。見本には `unmountOnExit` を付ける（Hono で中身が 2 回作られ、フォーカスが外れた） |
| D2 | Dialog | Esc と背面のクリックで閉じ、ボタンに戻る | 1 | 1 | — | 3 ブラウザ | 基本の操作 |
| D3 | Dialog | `unmountOnExit` で、閉じる途中に開き直しても最初の値に戻る | 1 | 1 | — | chromium | 377956e。閉じるアニメーションの間 Dialog が残るのは Chromium だけ |
| D4 | Dialog | `open` を渡して閉じるのを断ると、ブラウザが直接閉じた場合も開いたままになる | 1 | 1 | — | chromium | 開き直す処理は自作 |
| D5 | Dialog | 入れ子では Esc で内側だけを閉じ、フォーカスが順に戻る | 1 | 1 | — | chromium | 自作（`inner-dialogs.ts`） |
| D6 | Dialog | 入力のたびに親を描き直しても、モーダルとフォーカスが残る | — | 1 | — | chromium | hono 5.0.5 までの不具合（`limitations.md`） |
| D7 | Dialog | モーダルでない Dialog を Esc で閉じる | 1 | 1 | — | 3 ブラウザ | `closedby` のないブラウザ用の処理は自作 |
| D8 | Dialog | 描画の直後に開くボタンを押しても、`open` が `true` になる | 1 | 1 | — | chromium | Hono 版の開発中に起きた（`list-fixes.md` の D）。新規 |
| F1 | フォーカスの戻り先 | `open` だけで開いた Dialog を閉じると、押したボタンに戻る | 1 | 1 | — | 3 ブラウザ | e959061（Safari） |
| F2 | フォーカスの戻り先 | Menu の項目、Popover の中、Trigger のない Popover、Select から開いた場合の戻り先（4 件） | 4 | 4 | — | 3 ブラウザ | f9092e9、0a454a2 |
| F3 | フォーカスの戻り先 | 通信のあとで開く場合。そのまま待つ、画面の処理で入力欄に移る、フォーカスが動かない端末で入力を続ける（3 件） | 3 | 3 | — | 3 ブラウザ | fa89223。最後の 1 件はイベントを直接送る |
| F4 | フォーカスの戻り先 | 押したボタンが消えると `returnFocusTo` に移り、ほかに移したフォーカスは動かさない（2 件） | 2 | 2 | — | 3 ブラウザ | c58259b、a0e343e。消えた要素の blur はブラウザで差がある |
| F5 | フォーカスの戻り先 | 開いている間だけ描画した Dialog を閉じたあと、Select と Combobox がキーで開く（2 件） | 2 | — | — | chromium | 14629a7。React の描画の順番が原因なので React だけ |
| F6 | フォーカスの戻り先 | 閉じるのと同時に利用側がフォーカスを移した場合は、戻さない | 1 | 1 | — | chromium | 自作（`restoreFocus`） |
| F7 | フォーカスの戻り先 | フォーカスできる要素の中のボタンから開いても、ボタンに戻る | 1 | 1 | — | 3 ブラウザ | a0e343e。Safari だけで起きる。ふつうのボタンでは見つからない |
| K1 | 長押しとダブルクリック | Enter の長押しで、Button・リンク・送信・Tag の × が 1 回だけ動く。複数行の入力欄は改行を続ける | 1 | 1 | — | chromium | c7de97f |
| K2 | 長押しとダブルクリック | `pressOnce` が、繰り返しの Enter だけを止める | — | — | 1 | node | イベントの形のオブジェクトを渡すだけで確認できる |
| K3 | 長押しとダブルクリック | 長押しで、開いた先を実行しない。Dialog、alertdialog、Popover、Menu（Enter と Space）、Select、Combobox（7 件） | 7 | 7 | — | chromium | c7de97f |
| K4 | 長押しとダブルクリック | 開いた直後のキー。Menu、Select、Combobox（3 件） | 3 | 3 | — | chromium | 1d6fe5d。`slowFrames` で毎回再現できる。Hono の Menu と Combobox は新規 |
| K5 | 長押しとダブルクリック | ダブルクリックでは開いたまま、あとから背面を押すと閉じる | 1 | 1 | — | 3 ブラウザ | a0eaa10 |
| K6 | 長押しとダブルクリック | 押した時刻での判定。500ms 以内、500ms 以後、開くより前、対象が html（4 件） | 4 | 4 | — | chromium | eaec8e4。時刻を指定したイベントを送る。移すときに、修正前のコードに戻すと失敗することを確認する |
| K7 | 長押しとダブルクリック | 押している間に開く。マウス、取り消しのあとの「戻る」、指の長押し、押したあとで初めて描く（4 件） | 4 | 4 | — | chromium | 2c0ec96。指の操作は Chromium でしか送れない |
| P1 | Popover | 開くと中にフォーカスが移り、Esc で閉じるとボタンに戻る | 1 | 1 | — | 3 ブラウザ | 基本の操作。a0e343e |
| P2 | Popover | 外側のクリックで閉じ、ボタンに戻る | 1 | 1 | — | 3 ブラウザ | 基本の操作。フォーカスを戻す処理は自作 |
| P3 | Popover | Tab で外へ移ると閉じ、移った先にフォーカスが残る | 1 | 1 | — | 3 ブラウザ | 自作（`onFocusOut`）。Safari は toggle が届かないことがある |
| P4 | Popover | `open` を渡して閉じるのを断ると、開いたままになる | 1 | 1 | — | chromium | 開き直す処理は自作 |
| P5 | Popover | ボタンの下に、左端をそろえて表示する | 1 | 1 | — | chromium | 位置は自作の CSS |
| P6 | Popover | 開いている間だけ描画した Popover。閉じるとボタンに戻る、別のボタンを押すと移る（2 件） | 2 | 2 | — | 3 ブラウザ | 0a454a2（Safari）、14629a7 |
| P7 | Popover | 基準のボタンが隠れても、表示したままにする | 1 | — | — | chromium | 79d648c。Chromium だけで起きた。CSS だけの確認 |
| L1 | Popover | 重ねた場合に手前だけを閉じる。Dialog の中の Select の背面、Popover の中の Combobox の外側（新規）、Popover の中の Combobox の Esc。Tooltip の Esc は Dialog も閉じる（4 件） | 4 | 4 | — | chromium | ad50b12、2e12119、`escape-watch.ts` |
| T1 | Tooltip | マウスを乗せると表示して説明に加え、離れると消える。フォーカスは動かさない | 1 | 1 | — | chromium | 基本の操作 |
| T2 | Tooltip | キーボードで移ると表示し、マウスで押したあとのフォーカスでは表示しない | 1 | 1 | — | 3 ブラウザ | 自作。Safari の `:focus-visible` はほかと違う |
| T3 | Tooltip | ボタンを押すと消え、そのまま表示しない | 1 | 1 | — | chromium | 自作 |
| T4 | Tooltip | `hover-behavior.ts` の判定。待ち時間と説明の上への移動、待たない切り替え、タッチと無効、変換中を除く Esc（4 件） | — | — | 4 | chromium | 自作。c831d2f。タイマーを差し替えて待たずに確認する |
| T5 | Tooltip | `aria-label` と同じ文は、説明に加えない | 1 | 1 | — | chromium | 自作。表示しないと決まらないので node では確認できない |
| O1 | Toast | 表示すると題名と説明が読み上げの対象になり、× で閉じる | 1 | 1 | — | chromium | 基本の操作 |
| O2 | Toast | 時間が過ぎると消える | 1 | 1 | — | chromium | 基本の操作 |
| O3 | Toast | Dialog を開くと中に移って押せる。閉じると外に戻り、要素は作り直さない | 1 | 1 | — | 3 ブラウザ | 自作（`toast-behavior.ts`）。Firefox に既知の不具合がある |
| O4 | Toast | `type` の省略と `undefined`、更新で `type` を残す、成功も 5 秒（2 件） | 2 | 2 | — | chromium | 自作。a05973f |
| O5 | Toast | マウスを乗せたまま Dialog に移しても、離れたあとに消える | 1 | 1 | — | 3 ブラウザ | 自作。Safari は mouseout が届かない |
| O6 | Toast | 中にフォーカスがあるまま Dialog に移しても消える | 1 | 1 | — | chromium | 自作 |
| O7 | Toast | Dialog と同時に出した通知は、移し終わってから見せる | 1 | 1 | — | chromium | 自作 |
| O8 | Toast | 通知の上の Esc では通知だけを閉じ、入れ子の Dialog では一番手前に移る | 1 | 1 | — | chromium | 自作（`modal-stack.ts`） |
| O9 | Toast | Toaster をあとから置いても表示し、外すと入れ物も消える | 1 | 1 | — | chromium | 自作 |
| O10 | Toast | サーバーで呼んでも、通知がメモリに残らない | — | — | 1 | node | 自作（`createForRuntime`） |
| O11 | Toast | 題名に渡した要素の中のコンポーネントが、状態を持てる | — | 1 | — | chromium | 自作（`keepElements`）。Hono だけの問題 |
| O12 | Toast | `--ui-toast-offset-bottom` で下端からの距離が変わる | 1 | — | — | chromium | 自作の変数。CSS だけの確認 |
| M1 | Menu | 開いて ↓ と Enter で選択すると、`onSelect` を呼んで閉じ、ボタンに戻る | 1 | 1 | — | 3 ブラウザ | 基本の操作 |
| M2 | Menu | 入れ子を → で開き、← で戻る。選択するとすべて閉じる | 1 | 1 | — | 3 ブラウザ | 基本の操作。親子の結び付けは自作。WebKit で 2 段目が開かないことがある |
| M3 | Menu | チェックとラジオの項目を選択する | 1 | 1 | — | chromium | `RadioItemGroup` は自作 |
| M4 | Menu | 開いたまま続けて選択すると、最新の `onSelect` を呼ぶ。無効な項目は動かない | 1 | 1 | — | chromium | `onSelect` の差し替えは自作 |
| M5 | Menu | 入れ子の Menu が、位置が決まるまで画面の外にある | 1 | 1 | — | chromium | 5b46453 |
| Z1 | 一覧の位置 | 開き直したとき、前の位置に表示しない。Select と Menu（2 件） | 2 | 2 | — | chromium | 5e45c71。`use-top-layer.ts` は 4 つのコンポーネントで共通 |
| Z2 | 一覧の位置 | 最初から開いている場合と、閉じてすぐ開いた場合の位置 | 1 | 1 | — | chromium | 自作（`use-top-layer.ts`） |
| Z3 | 一覧の位置 | Dialog が開くアニメーションの途中で開いても、位置がずれない | 1 | 1 | — | chromium | 自作（`layer-position.ts`） |
| C1 | Combobox | `open` を値で渡して離れる。開いた直後の Tab、Shift+Tab、Esc、外側のクリック、閉じるのを断ったまま Tab（5 件） | 5 | 5 | — | chromium | 49fc9b0、50fec8c。短い書き方で確認すると、組み立てる書き方の処理も通る |
| C2 | Combobox | Tab で欄の中のボタンに移っても、閉じない | 1 | 1 | — | chromium | 自作（`closeOnLeave`） |
| C3 | Combobox | Option+Tab で離れると、候補を選択する | 1 | 1 | — | chromium と webkit | 5c01acc、e1a5f56。Firefox は移らない |
| B1 | Button と signal | 処理中は押せないがフォーカスできる。リンクの形で無効にすると押せない | 1 | 1 | — | chromium | 自作。ほかの担当に Button のチェックがない |
| S2 | Button と signal | signal を渡した値が、描き直さずに反映される。Button、Pagination、Progress、Avatar、Sidebar、Timeline、Badge、Alert、Steps、FileUpload、Menu の項目（11 件） | — | 11 | — | dom | 変換では見つからない書き方がある（`packages.md`） |
| S3 | Button と signal | signal で開閉や名前を変えても描き直さない。Dialog、Popover、Tooltip、Toaster（4 件） | — | 4 | — | chromium | S2 と同じ。開閉は happy-dom で再現できない |
| Y1 | Button と signal | Menu・Select・Combobox に `key` を付けても、React の警告が出ない | 1 | — | — | node | 9cc7d5b。警告は React だけにある。サーバーで描画しても警告が出る |
| X1 | タッチ端末 | 入力欄と Select の文字が 16px 以上 | 1 | — | — | chromium | 8545733。CSS だけの確認。タッチの設定を付けて動かす |
| X2 | タッチ端末 | 狭い枠の Select で、2 桁の数字が欠けない | 1 | — | — | chromium | CSS だけの確認。タッチの設定を付けて動かす |
| X3 | タッチ端末 | 押せる範囲が 24px 以上で、2 回押しても拡大しない。hisui と kohaku（2 件） | 2 | — | — | chromium | 8545733。CSS だけの確認。大きさはデザインで変わる |
| X4 | タッチ端末 | 数字と日付の欄に `autocorrect="off"` が付く | 1 | 1 | — | node | サーバーの HTML で確認できる |
| N1 | functions | コピーの表示。戻す時間、続けて押す、遅い書き込み、遅れて届いた結果、失敗（5 件） | — | — | 5 | node | 4e29007。クリップボードとタイマーを差し替える |
| N2 | functions | 二重送信の防止。同時に 2 回、失敗、同期の例外、結果の受け取り（4 件） | — | — | 4 | node | DOM を使わない |
| N3 | functions | 保存と削除、保存が禁止された環境と容量を超えた場合（2 件） | — | — | 2 | node | `localStorage` を差し替える |
| N4 | functions | 変換中かどうかの判定 | — | — | 1 | node | DOM を使わない |
| N5 | functions | `functions` に、ほかのファイルやパッケージが含まれない | — | — | 1 | node | ビルドの結果を調べる |
| N6 | functions | ショートカット。OS ごとの mod、入力欄と編集できる要素の中、長押し、変換中、かな入力、書き間違い（6 件） | — | — | 6 | chromium | 要素の種類とイベントを使う |
| N7 | functions | 見出し。枠の中のスクロールと下端、ページ全体と高さの変化（2 件） | — | — | 2 | chromium | 位置の計算が必要 |
| N8 | functions | 取得に時間がかかってもコピーできる | — | — | 1 | 3 ブラウザ | Safari と Firefox は、押してから時間が経つと拒否する |
| N9 | functions | サーバーから返るエラーの欄に移る | — | 1 | — | 3 ブラウザ | 画面の更新を待つ処理は、Safari で差があった。React は `check-errors.mjs` に寄せる |
| N10 | functions | hooks。コピーと二重送信は画面から消えたあとも使える、離脱の警告を解除できる、ショートカットを解除する（4 件） | 4 | 4 | — | chromium | React と Hono で別に書いている |
| N11 | functions | hooks。見出しの探し直し、続きの読み込みと失敗したときの停止（2 件） | 2 | 2 | — | chromium | 同上。IntersectionObserver を使う |

## 新しく足すテスト

`list-fixes.md` の対応表と照らし合わせた。開閉するコンポーネントの不具合には、すべて対応するテストがある。Combobox の入力に関わる fe84467・57986f7・e1a5f56 は、入力欄の担当に任せる。次の 3 つは今のチェックにないので、新しく書く。上の数に含めている。

| 番号 | 内容 | 不具合 |
|---|---|---|
| D8 | 描画の直後に Dialog を開くボタンを押しても、`open` が `true` になる | `list-fixes.md` の D |
| L1 の 1 つ | Popover の中で候補の一覧を開いて外側を押すと、一覧だけを閉じる | 2e12119 |
| K4 の 2 つ | Hono 版の Menu と Combobox で、開いた直後のキーが正しく働く | 1d6fe5d |

F1・F2・F7・P6・C3 は、WebKit を macOS で動かす必要がある。`list-fixes.md` の調査によると、Linux の WebKit はボタンのクリックと Option+Tab の動作が Safari と違い、不具合を見つけられない。

## 値の渡し方の総当たり

**土台のテストにまとめられる。ただし、Combobox だけは専用のテスト（C1・C3）を残す。**

今は、6 コンポーネントの離れ方 25 通りに、「渡さない・値・signal・閉じるのを断る」を掛けている。

- `open` を受け取る処理は 2 種類しかない。Dialog と Popover は `lib/state.ts` の `useControllable`、Menu・Select・Combobox は `useMachine` を使う。コンポーネントごとに繰り返しても、同じ処理を通る
- React の「signal で渡す」は、「値で渡す」と同じ確認になっている。見本の `useDirect` が、React では `useState` そのもののため
- Dialog と Popover の「断る」は、開き直す処理をそれぞれに書いているので残す（D4・P4）
- Combobox は、`open` を値で渡したときだけ起きる不具合が 2 回あった（49fc9b0、50fec8c）。原因は Combobox のコードにあり、土台のテストでは見つからない

土台に必要なテストは次のとおり。上の 131 件には含めていない。

| 対象 | 内容 | React | Hono | 環境 | 今の状態 |
|---|---|---|---|---|---|
| `lib/state.ts` の `useControllable` | 値を渡さなければ自分で持つ。値を渡すと、その値に従う。signal（Hono だけ）でも同じ。断ると、変更は通知するが値は変わらない。同じ値への変更は通知しない | 1 | 1 | dom | ない |
| `lib/zag.tsx` の `useMachine` | 値で渡して親を描き直すと、新しい値になる。断ると、変更は通知するが値は変わらない | 1 | 1 | dom | `zag-hono-jsx` に、signal で渡す場合と断る場合だけがある |
| `lib/use-presence.ts` の `usePresence` | `lazyMount` は初めて開くまで描かない。`unmountOnExit` は閉じると消す。どちらもなければ、閉じている間も残して隠す。隠すのは閉じた次のフレーム | 1 | 1 | dom | ない |
| `scripts/lib/to-hono.mjs` | `onFocus` と `onBlur` を `onFocusIn` と `onFocusOut` に変換する。`input` と `textarea` では変換しない | — | 1 | node | ない |

## signal を渡す確認

`parts/direct.mjs` は、1 コンポーネント 1 件にして happy-dom に移す案を採用する（S2）。

- 変換は共通でも、コンポーネントの書き方によっては描き直しが起きる。土台のテストだけでは見つからない
- 見本を並べて `test.each` で繰り返せば、コンポーネントが増えても 1 行足すだけで済む
- 確認するのは属性と描き直しの回数だけにする。次の操作は happy-dom では確認せず、それぞれの担当のテストに任せる
  - Avatar の画像の読み込み
  - Steps のフォーカスの移動
  - FileUpload のファイルの選択と削除
- Dialog・Popover・Tooltip・Toaster は、開閉を happy-dom で再現できないので、Chromium に置く（S3）

## ほかの担当に寄せるもの

| 今の場所 | 移す先 | 確認が必要な内容 |
|---|---|---|
| `parts/dialog.mjs`「値で開閉する Dialog」 | Field | 補足文とエラーが `aria-describedby` に入ること、`aria-invalid` |
| `parts/dialog.mjs`「変更を断る」 | 入力欄 | 入力を断ると、元の文字に戻ること |
| `check-functions.mjs`「エラーの欄への移動」の React 版と高負荷 | `check-errors.mjs` | サーバーから遅れて返るエラーの欄に移ること |
| `parts/direct.mjs` の操作 | Pagination、Steps、Avatar、Progress、FileUpload | 件数が減ると最後のページになること、処理中と完了の表示 |

Combobox と Select の K3・K4・C1〜C3 は、この一覧で数えている。入力欄の担当の一覧にも同じものがあれば、片方を消す。

反対に、`check-forms.mjs` の「変換中の Esc」のうち Tooltip の分は、T4 で確認する。

## 判断に迷ったもの

### 決まったこと

1. **細かい条件の確認**: React 版と Hono 版の両方で動かす
2. **詰まったときのダブルクリック（K6）**: 時刻を指定したイベントに変える。移すときに、修正前のコードに戻すと失敗することを確認する。今のチェックは負荷で結果が変わり、最後の実行でも `check-press` の 2 件が失敗した（3 回の再実行では成功）
3. **入れ子の Menu（M2）**: 3 ブラウザに置く。WebKit で → を押しても 2 段目が開かないことがあるので、テストが不安定になる可能性がある
4. **描画の直後に押す Dialog のボタン**: D8 として足す

### 移すときに試すこと

書けない場合は、そのとき相談する。

1. **タッチの設定（X1・X2）**: Playwright の `isMobile` と `hasTouch` を、`vitest.config.ts` で指定できるか
2. **指の長押し（K7）**: Chromium の開発者向けの命令（CDP）を、Vitest から送れるか

### 残っている注意点

- **離脱の警告（N10）**: ブラウザの確認が表示されることは調べず、`beforeunload` を止めたかどうかだけを見る。Vitest はテストを枠の中で動かすので、ページの移動を試せない
