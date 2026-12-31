# 過去の不具合とチェックの対応表、GitHub Actions の構成案

## 要約

- 調べた修正は 46 件（ui-base の fix 44 件、design-css の fix 2 件）。ほかに、feat などのコミットと文書に記録のある不具合を 11 件加えた
- 46 件のうち **40 件は今のチェックで見つけられる。6 件は見つけられない**（下の「今のチェックで見つけられないもの」）
- 46 件を見つけられる一番軽い環境は、静的 6 件、Node 3 件、Chromium 28 件、3 ブラウザ 6 件、その他 3 件。happy-dom に置けるものはなかった
- ブラウザを 3 つ動かさないと見つからない不具合は少ない。ただし、Safari のフォーカスの不具合は **Linux の WebKit では再現しない**。GitHub Actions では、WebKit だけ macOS で動かす必要がある
- 見逃しがないかを試すために戻す修正は 10 件選んだ。1 件（7 番）は今のチェックでも見つからないので、新しいテストが必要
- GitHub Actions は、普段は 2 ジョブで `--changed`、npm に公開する前は 6 ジョブで全部を動かす案

ブラウザのチェックは動かしていない。表は、コミットの差分・チェックのソース・ui-base の文書を読んで作った。「戻すと失敗する」も、ソースを読んで判断したもの。

## 表の見方

**環境**は、共通の指示の番号。1 静的 ／ 2 Node ／ 3 happy-dom ／ 4 Chromium ／ 5 3 ブラウザ ／ 6 その他。

**ブラウザの差**は、コミットの本文・コード内のコメント・ui-base の文書に書かれていたもの。記録がなければ「記録なし」とした（差がないことを確認したわけではない）。

**今のチェック**は「ファイル名「group の名前」」で書く。`check-*.mjs` は `scripts/`、それ以外の `*.mjs` は `scripts/hono/parts/` にある。group の名前の一部をコードで作っているものは、実行時の名前か「◯◯」で書いた。`check-*.mjs` は React 版だけ、`parts/` は React 版と Hono 版の両方を動かす。

**対象**の「共通」は、React 版と Hono 版の両方で起きるもの。`packages/core` にあるか、React 版から Hono 版に変換されるコードが原因。

## 修正コミットの対応表

### 開閉と、押したときの動作

| # | コミット | 起きていたこと | 対象 | ブラウザの差 | 今のチェック | 環境 |
|---|---|---|---|---|---|---|
| 1 | ad50b12 | Dialog の中で候補の一覧を開いて背面を押すと、Dialog まで閉じて入力が消えた | 共通 | 記録なし | check-forms「Dialog の中」、check-date「Dialog の中」、date-picker.mjs「Dialog の中」 | 4 |
| 2 | 2e12119 | Popover の中で候補の一覧を開いて外側を押すと、Popover まで閉じた | CSS | 記録なし | **なし**。popover.mjs「中に Menu と Combobox を置く」は Esc だけを確認している | 4 |
| 3 | 377956e | 閉じるアニメーションの途中で Dialog を開き直すと、前に入力した値が残っていた | 共通 | Chromium だけ。ほかの 2 つは、閉じる途中の Dialog を残さない | check-dialog「閉じるアニメーション」、dialog.mjs「閉じるアニメーション」 | 4 |
| 4 | c7de97f | Enter や Space を押し続けると、ボタンが何度も実行され、開いた先のボタンまで実行された | 共通 | 記録なし | check-press「ボタンの長押し」「Dialog と Popover」「Menu と Select」「Tag」、dialog.mjs「長押し」「長押しと Dialog」、popover.mjs「長押し」ほか | 4 |
| 5 | a0eaa10 | Dialog を開くボタンをダブルクリックすると、開いてすぐ閉じた | 共通 | 記録なし | check-press「ダブルクリック」、dialog.mjs「ダブルクリック」 | 4 |
| 6 | eaec8e4 | 5 の修正後も、開いた直後に処理が詰まると閉じた | 共通 | WebKit は毎回失敗する。Chromium と Firefox は、修正前でも通ることがある | check-press「処理が詰まっているときのダブルクリック」 | 5 |
| 7 | 2c0ec96 | 5 の修正後も、押してから離すまでの間に Dialog が開くと閉じた | 共通 | 押した対象が html になるのは Chromium だけ | check-press「押している間に開く Dialog」「処理が詰まっているときのダブルクリック」 | 4 |
| 8 | 79d648c | 狭い行で Button が縮んで文字が折り返した。基準のボタンが隠れると Popover も見えなくなった | CSS | Popover は Chromium だけ。Button は記録なし | check-parts「Button の幅」「Popover の anchor」 | 4 |
| 9 | 5b46453 | 入れ子の Menu が、開いた瞬間に親と同じ場所に出て、項目が強調されなくなった | CSS | 記録なし | menu.mjs「入れ子の Menu の最初の位置」 | 4 |
| 10 | 5e45c71 | 一覧を開き直した瞬間に、前の位置に出た | 共通 | 記録なし | menu.mjs「入れ子の Menu を、動かしてから開き直す」、open-state.mjs「◯◯ の位置: 開き直す」 | 4 |
| 11 | a05973f | 成功の Toast だけが 2 秒で消えた（ほかは 5 秒） | 共通 | なし（設定値の漏れ） | toast.mjs「種類と名前」 | 4 |

### フォーカス

| # | コミット | 起きていたこと | 対象 | ブラウザの差 | 今のチェック | 環境 |
|---|---|---|---|---|---|---|
| 12 | f9092e9 | Menu の項目から開いた Dialog を閉じると、フォーカスがページの先頭に戻った | 共通 | 記録なし | check-dialog「open だけで開いた Dialog を閉じたあとのフォーカス」、menu.mjs「Menu と Dialog」 | 4 |
| 13 | c58259b | 保存や削除で Dialog を開いたボタンが消えると、フォーカスが失われた | 共通 | 記録なし | check-screen「保存や削除で行が消えたときのフォーカス」「削除と取り消し」、check-dialog「閉じたあとのフォーカス」 | 4 |
| 14 | a0e343e | Dialog と Popover を閉じても、フォーカスが開いたボタンに戻らなかった。閉じたあとにボタンが消えた場合も失われた | 共通 | 前半は Safari だけ（クリックしたボタンにフォーカスを置かないため） | check-dialog「閉じたあとのフォーカス」 | 5 |
| 15 | e959061 | `open` だけで開いた Dialog を閉じても、押したボタンに戻らなかった | 共通 | Safari だけ | check-dialog「open だけで開いた Dialog を閉じたあとのフォーカス」「押してもフォーカスが動かないブラウザ」 | 5 |
| 16 | fa89223 | 15 の修正で、押したあとに入力欄へ移っても、閉じるとボタンに戻るようになっていた | 共通 | 記録なし | check-dialog「open だけで開いた…」（「待つ間に画面の処理で入力欄へ移しても…」の確認） | 4 |
| 17 | 0a454a2 | Popover や Select から開いた Dialog と、`open` だけで開いた Popover を閉じても、押したボタンに戻らなかった | 共通 | 後半は Safari。前半は記録なし | check-dialog「open だけで開いた…」、popover.mjs「Dialog との組み合わせ」「開いている間だけ描画する Popover」 | 5 |
| 18 | 14629a7 | 開いている間だけ描画した Dialog や Popover を閉じたあと、Select と Combobox がキーに反応しなかった | React | 記録なし | check-dialog「open だけで開いた…」（「Select に戻ったあと、Enter で開く」など） | 4 |

### 候補の一覧（Select・Menu・Combobox）

| # | コミット | 起きていたこと | 対象 | ブラウザの差 | 今のチェック | 環境 |
|---|---|---|---|---|---|---|
| 19 | 1d6fe5d | 開いた直後に Enter を押すと、違う項目が選択されたり、フォームが送信されたりした | 共通 | 3 つとも起こりうる（再現の記録は Chromium と WebKit） | check-press「開いた直後のキー」、select.mjs「開いた直後のキー」。Hono 版の Menu と Combobox は確認していない | 4 |
| 20 | fe84467 | Combobox を開いた直後に入力すると、なくなった候補が強調されたままで、Enter で選択できなかった | 共通（最初に見つけたのは Hono） | 記録なし | combobox.mjs「Combobox に速く入力する」 | 4 |
| 21 | f69863b | Combobox に入力してすぐ Tab を押すと、一覧が開いたまま残った | 共通 | Chromium と WebKit | combobox.mjs「Combobox の一覧を開いてすぐ Tab を押す」、open-state.mjs「Combobox: 開いた直後の Tab」 | 4 |
| 22 | 57986f7 | Combobox の候補があとから届くと、選択中の名前が欄に表示されなかった | 共通 | 記録なし | combobox.mjs「Combobox の候補があとから届く」、combobox-short.mjs「あとから届く候補」 | 4 |
| 23 | 49fc9b0 | `open` を渡した Combobox で Tab を押すと、フォーカスが元の欄に戻った（21 の修正が原因） | 共通 | 記録なし | open-state.mjs「Combobox: Tab」「Combobox: 開いた直後の Tab」 | 4 |
| 24 | 50fec8c | 短い書き方の Combobox に `open` を渡すと、欄を離れてもフォーカスが戻った | Hono | 記録なし | open-state.mjs「ComboboxShort: Shift+Tab」「ComboboxShort: 外側のクリック」 | 4 |
| 25 | 5c01acc | Mac の Option+Tab で Combobox を離れると、入力した文字が消えた | 共通 | Mac の Safari と Chrome。Firefox は Option+Tab では移らない | open-state.mjs「Combobox: Option+Tab」 | 5（macOS） |
| 26 | e1a5f56 | 25 の修正で、フォーカスが移らない Option+Tab でも候補が選択されるようになっていた | 共通 | Firefox。Windows の Alt+Tab も同じ | combobox.mjs「フォーカスが移らない Alt+Tab」（イベントを送って再現するので、Chromium でも確認できる） | 4 |
| 27 | 9cc7d5b | `Menu.RadioItem` と `Menu.CheckboxItem` に `key` を付けると、React の警告が出た | React | なし | keys.mjs「key を付けた項目に渡した値」 | 2 |

### フォームと入力

| # | コミット | 起きていたこと | 対象 | ブラウザの差 | 今のチェック | 環境 |
|---|---|---|---|---|---|---|
| 28 | 5f26fd2 | 日本語の変換を確定すると、NumberInput と DatePicker の入力の途中の文字が元の値に戻った | 共通 | Safari だけ（変換を確定する Enter の形が違うため）。同じ形のイベントを送れば、ほかでも再現する | check-number「変換を確定する Enter（Safari）」、check-date「入力」、number-input.mjs「変換を確定する Enter（Safari）」 | 4 |
| 29 | c831d2f | 日本語の変換を取り消す Esc で、Tooltip が閉じた | 共通 | Safari だけ。28 と同じ方法で再現する | check-forms「変換中の Esc」。Dialog の確認は、修正前のコードでも通る | 4 |
| 30 | daca17d | ① エラーの文が読み上げに伝わらなかった ② カレンダーの月の移動が伝わらなかった ③ form action のあとに Checkbox などの表示が値とずれた | ①② 共通、③ React | ① は Safari と iOS の VoiceOver。③ は記録なし | check-forms「読み上げに渡す内容」「リセット」、checkbox.mjs「form の action」 | 4（① は 2） |
| 31 | 35027e8 | Select が、リセットのあとに表示と違う値を送信した。form action のあとに選択した値が消えた | リセットは共通、form action は React | 記録なし | check-forms「リセット」、select.mjs「送信とリセット」「form の action」 | 4 |
| 32 | cd21568 | 中身が空の signal を NumberInput の `name` に渡すと、送信用の input ができた | Hono | なし | **なし**。signal を `name` に渡した見本がない | 2 |
| 33 | 8545733 | スマートフォンで入力欄が拡大され、押せる範囲も狭かった。数字と日付の欄で自動修正が働いた | CSS と共通 | 文字の拡大は iPhone の Safari | check-touch の全 group。Firefox はタッチ端末を再現できない | 4（自動修正の属性は 2） |
| 34 | 4e29007 | コピーの直後にもう一度押すと、「コピーしました」が一瞬消えた | 共通 | なし | check-functions「書き込みに時間がかかるコピー」 | 2 |

### 見た目

| # | コミット | 起きていたこと | 対象 | ブラウザの差 | 今のチェック | 環境 |
|---|---|---|---|---|---|---|
| 35 | 4b93d24 | kohaku で、エラーのある入力欄にフォーカスしても輪が見えなかった | CSS | なし | **なし**。d38c81c の確認は、枠がブラウザの標準のままかどうかだけを見る | 4 |
| 36 | 60d8015 | Alert のアイコンと Timeline の丸が、背景に対して見えにくかった | CSS | なし | check-css（コントラスト比） | 1 |
| 37 | 6666236 | hisui の dark で、success・warning・info の塗りの上の文字が読みにくかった | CSS | なし | check-css（コントラスト比） | 1 |
| 38 | 32265b8 | FileUpload の一覧が、ドロップする場所に重なった | CSS | Firefox だけ（`:has()` の判定が更新されない） | check-files「選択と送信」 | 5 |
| 39 | fbd985f | 見本の Paws & Paths で、動きを減らす設定でもボタンが浮き上がった | CSS（見本） | なし | **なし**。`examples/` の CSS は、どのチェックも見ていない | 1 |
| 40 | d38c81c | キーボードで選択したときの枠が、一部のボタンだけブラウザの標準の色になっていた | CSS | 記録なし | check-hono-parts（最後の「枠がブラウザの標準のままの部品がない」）、check-parts「page.css のフォーカスの枠」 | 4 |
| 41 | 5b76dfd | CSS を読み込む順番で、Combobox の × の位置が変わった | CSS | なし | check:entries（`scripts/lib/entries-css.mjs` の `conflicts`） | 1 |

### パッケージと開発用

| # | コミット | 起きていたこと | 対象 | ブラウザの差 | 今のチェック | 環境 |
|---|---|---|---|---|---|---|
| 42 | 5f440aa | 使う側のテストを jsdom で動かすと、Toaster・Table・FileUpload を置いただけで画面が表示されなかった | React | なし（jsdom だけ） | check-jsdom。Hono 版は確認していない | 6（jsdom） |
| 43 | 65a5616 | `@internationalized/date` が `dependencies` になかった | 共通 | なし | check-deps（修正のあとに追加） | 1 |
| 44 | 65ec46e | ルートの `package.json` に `@zag-js/*` が足りなかった | 開発用 | なし | check-deps | 1 |
| 45 | d66849c | Steps の見本で、入力欄とボタンの間に余白がなかった | 開発用（見本） | なし | **なし**（目視） | 6 |
| 46 | 9310930 | `pnpm shoot` が、同じ名前のボタンが 2 つあって失敗した | 開発用 | なし | **なし**。`pnpm shoot` を動かすとわかる | 6 |

## 今のチェックで見つけられないもの

| # | 内容 | 案 |
|---|---|---|
| 2 | Popover の中の一覧と、外側のクリック | **Chromium に 1 件足す**。入力が消える不具合なので、残す基準の 2 に当てはまる |
| 32 | 空の signal を渡した `name` | **Node に 1 件足す**。サーバーの HTML に `type="hidden"` がないことを確認する |
| 35 | エラーのある入力欄の輪 | **Chromium に 1 件足す**。kohaku で、輪の太さと距離の合計が枠線の太さより大きいことを確認する |
| 39 | 見本の CSS の、動きを減らす設定 | 足さない。製品のコードではない |
| 45・46 | 見本の余白、撮影のスクリプト | 足さない。使う人に影響しない |

一部だけ見つけられないもの:

- 19: Hono 版の Menu と Combobox。Select は確認している。Menu の修正は `use-top-layer.ts`、Combobox の修正は `combobox.tsx` にあり、どちらも変換で Hono 版にも入る
- 29: Dialog の分は、修正を戻しても失敗しない。Tooltip の分だけを残せばよい
- 33: Firefox のタッチ端末

## ほかのコミットと文書に記録のある不具合

feat などのコミットの本文に書かれていたのは A と B と K。残りは ui-base の `docs/result-*.md` に書かれていたもの。

| | 出典 | 起きていたこと | 対象 | 今のチェック | 環境 |
|---|---|---|---|---|---|
| A | 6aa00f6 | 選択肢が増減すると、Select が表示と違う値を送信した | 共通 | select.mjs「描き直しと選択肢の増減」 | 4 |
| B | be04860 | 候補にない文字を許可する Combobox で、リセットしても最初の文字に戻らなかった | React | combobox.mjs「Combobox のフォーム」 | 4 |
| C | result-hono.md | Dialog の `unmountOnExit` の中身が 2 回作られ、最初のフォーカスが外れた | Hono | dialog.mjs「コメントの Dialog」「メモの Dialog」 | 4 |
| D | result-hono.md | 描画の直後に Dialog のボタンを押すと、開いているのに `open` が `false` のままになった（3 ブラウザで再現） | Hono | 直接確認するものは見つからなかった | 4 |
| E | result-hono.md | 送信しても、PasswordInput の文字が表示されたままになった | Hono | password-input.mjs「PasswordInput の表示の切り替え」「最初の操作で送信」 | 4 |
| F | result-hono-popup.md | Table を描き直すと、固定した列が重なった | Hono | table.mjs「列の固定」 | 4 |
| G | result-hono-forms.md | 変更を断る入力欄で、日本語の変換を確定した文字が消えた。**Firefox だけ** | Hono | text-value.mjs「◯◯ の日本語の変換（イベント…）」。Firefox と同じ順番のイベントを送れば、Chromium でも確認できる | 4 |
| H | result-hono-signal.md | signal で渡した中身が、`[object Object]` という文字になった | Hono | toast.mjs「題名などに渡した要素」「signal のまま渡した名前」 | 3 |
| I | result-overlays.md | マウスを乗せたまま Toast を移すと、消えなくなった。**Safari だけ** | 共通 | toast.mjs「Dialog の開閉と重なる通知」 | 5 |
| J | toast.tsx のコメント | Toast に `type: undefined` を渡すと、画面全体が消えた | 共通 | toast.mjs「種類と名前」 | 4 |
| K | 54a0acb | Zag.js の設定を 1 つ読むたびに全部をコピーし、Select の ↓ が遅かった | Hono | **なし**。速さは確認していない。足さなくてよい（結果は変わらず、時間の計測は負荷で揺れる） | 6 |

Hono は変更を断っても自分で値を戻さないこと（4252d32・df82f0e・070df5a）は、不具合ではなく React との違いとして最初から対応していたので、表に入れていない。`text-value.mjs`・`checkbox.mjs`・`radio-group.mjs` の「断る」確認で見つけられる。D は、`dialog.tsx` で `useLayoutEffect` を使う理由としてコメントに残っている。

## わざと戻す修正

チェックを減らしたあと、1 件ずつ戻して、テストが失敗するかを試す。10 件のうち 9 件は、今のチェックなら失敗するはず。7 だけは今も見つからない。

行番号は 37ba422 のもの。コンポーネントの `.tsx` を戻した場合は、`pnpm build:hono` を動かしてから Hono 版を試す。`pnpm check` は使わない（`check:hono` が「変換していない」という別の理由で失敗するため）。

| | 元の # | 分野 | 戻し方 | 失敗するはずの環境と確認 |
|---|---|---|---|---|
| 1 | 1 | 重ねて表示 | `packages/core/src/dialog/dialog-behavior.ts:105` の `\|\| (target === content && hasDismissiblePopover(content))` を消す | Chromium。Dialog の中の一覧と背面のクリック |
| 2 | 14 | フォーカス・Safari | `packages/core/src/dialog/dialog-behavior.ts:248` の `button.focus();` を消す | **macOS の WebKit だけ**。フォーカスできる要素の中のボタンに戻るか |
| 3 | 18 | フォーカス・React | `packages/core/src/top-layer/opener.ts:67` の `queueMicrotask(() => { … })` をやめ、中身をその場で実行する | Chromium の React 版。Select に戻ったあと Enter で開くか。Hono 版は通ってよい |
| 4 | 28 | IME | `packages/core/src/functions/is-composing.ts:9` の `\|\| event.keyCode === 229` を消す | Chromium の React 版と Hono 版。NumberInput と DatePicker |
| 5 | 27 | React | `packages/core/src/lib/split-props.ts:10` の `split({ ...props })` を `split(props)` にする | Node の React 版。`key` の警告 |
| 6 | 24 | Hono・signal | `packages/react/src/components/combobox/standard-combobox.tsx:92` を `else filter.onOpenChange(details);` にし、`pnpm build:hono` | Chromium の Hono 版。React 版は通ってよい |
| 7 | 32 | Hono・サーバーの HTML | `packages/react/src/components/number-input/number-input.tsx:130` の `read(name) &&` を `name &&` にし、`pnpm build:hono` | Node の Hono 版。**今のチェックでは見つからない** |
| 8 | 9 | CSS・位置 | `packages/styles/components/options.css:20-21` の `--x: initial;` と `--y: initial;` を消す | Chromium。入れ子の Menu を開いた瞬間の位置 |
| 9 | 38 | CSS・Firefox | `packages/styles/components/file-upload/file-upload.css:29` の `:where([data-empty])` を `:where(:not(:has([data-part="item"])))` にする | **Firefox だけ**。一覧とドロップする場所の重なり |
| 10 | 34 | 計算（DOM なし） | `packages/core/src/functions/copy.ts:35` の `if (timer !== undefined) resetLater();` を消す | Node。時計を置き換えて確認する |

- 分野の内訳: 重ねて表示 1、フォーカス 2、IME 1、React だけ 2（3 と 5）、Hono だけ 2、CSS 2、DOM なし 1（3 はフォーカスと React の両方に数えた）
- 8・9 は CSS、1〜5 と 10 は `packages/core` の変更なので、`--changed` が必要なテストを選ぶかの確認にも使える
- 5 は、React 19.3 の `renderToString` で、`props.key` を読むと警告が出て、写してから読むと出ないことを Node で確認した
- 足すなら、フォームのリセット（#31）と、CSS を読み込む順番（#41。静的）

## GitHub Actions の構成案

### 公式ドキュメントで確認したこと

2026-12-31 に確認した。

| 項目 | 内容 | 出典 |
|---|---|---|
| 料金 | 公開リポジトリの標準ランナーは、無料で時間の上限もない | [1] |
| `ubuntu-latest` | 4 CPU、メモリ 16 GB、SSD 14 GB（x64） | [1] |
| `macos-latest` | 3 CPU（M1）、メモリ 7 GB、SSD 14 GB（arm64） | [1] |
| `ubuntu-slim` | 1 CPU、メモリ 5 GB、SSD 14 GB | [1] |
| 同時に動かせるジョブ | Free は 20（うち macOS は 5）、Pro は 40（macOS は 5） | [2] |
| 1 ジョブの時間 | 6 時間まで | [2] |
| macOS の待ち時間 | 混雑していると、始まるまでに時間がかかることがある | [1] |
| キャッシュの容量 | 1 リポジトリで合計 10 GB（標準）。超えると、最後に使った日が古いものから消える | [3] |
| ブラウザのキャッシュ | Playwright は勧めていない。復元の時間がダウンロードと変わらず、Linux で必要な OS のパッケージはキャッシュできないため | [4] |
| Vitest の `--changed` | コミットやブランチを渡すと、そこからの変更に関係するテストだけを動かす。`forceRerunTriggers` に当てはまるファイルが変わると、全部を動かす | [5][6] |
| Vitest の `--shard` | テストの件数ではなく、ファイルの数で分ける | [7] |

このリポジトリは公開で、上の「公開リポジトリ」に当てはまる。asahi の GitHub のプランは、API の応答に含まれず確認できなかった。案は最大 6 ジョブなので、Free でも上限に届かない。

[1]: https://docs.github.com/en/actions/reference/runners/github-hosted-runners
[2]: https://docs.github.com/en/actions/reference/limits
[3]: https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching
[4]: https://playwright.dev/docs/ci#caching-browsers
[5]: https://vitest.dev/config/changed
[6]: https://vitest.dev/config/forcereruntriggers
[7]: https://vitest.dev/guide/improving-performance#sharding

### WebKit を macOS で動かす理由

Linux の WebKit は、Safari と動作が違う。WebKit のソースコード（main ブランチ）を読んで確認した。Linux で実際に動かしてはいない。

| 動作 | macOS の WebKit（Safari） | Linux の WebKit |
|---|---|---|
| ボタンをクリックしたとき | フォーカスを置かない | フォーカスを置く |
| Tab でボタンに移る | 標準では移らない。Option+Tab で移る | 移る |

- 根拠は、WebKit の `HTMLFormControlElement::isMouseFocusable` と `EventHandler::tabsToAllFormControls`。どちらも OS で処理を分けている
- Linux で動かすと、#14・#15・#17 は修正を戻しても通ってしまう。逆に、「Safari ではボタンにフォーカスが移らない」と書いた今の確認は失敗する
- Chromium も、Mac 以外では Option（Alt）+Tab を無視する（`KeyboardEventManager::DefaultTabEventHandler`）。#25 は Linux の Chromium では確認できないので、macOS の WebKit に置く

### 普段（main への push）

`ubuntu-latest` の 2 ジョブを並べて動かす。

| ジョブ | 内容 | ブラウザ |
|---|---|---|
| `check` | `pnpm check`（型、lint、書式、CSS、変換、依存、README） | 不要 |
| `test` | `vitest run --changed <前回成功したコミット>`。Node、happy-dom、Chromium | Chromium だけ |

- Firefox と WebKit は動かさない。46 件のうち 3 ブラウザが必要なのは 6 件で、公開の前に見つかれば間に合う
- **比べる相手は、直前の push ではなく、前回成功したコミットにする。** 直前の push と比べると、失敗したあとに関係のない変更を push したときに、失敗したテストが選ばれず、成功に見える。前回成功したコミットは、GitHub の API でこのワークフローの成功した実行から取得する。見つからないとき（初回や履歴を書き換えたとき）は全部を動かす
- `actions/checkout` は、標準では最新の 1 コミットしか取得しない。比べる相手が必要なので `fetch-depth: 0` にする
- 新しい push があれば、動いている古い実行は `concurrency` で止める。前回成功したコミットと比べるので、止めた分の変更も次の実行に含まれる
- ドキュメントだけの変更では `test` を動かさない案もあるが、`--changed` が何も選ばずに終わるので、条件は足さない

### npm に公開する前

手動（`workflow_dispatch`）で、全部のテストを動かす。`docs/release.md` の手順 2（チェック）の「3 つのブラウザのチェック」をこれに置き換える。先にコミットを push しておく必要がある。

| ジョブ | ランナー | 内容 |
|---|---|---|
| `check` | `ubuntu-latest` | `pnpm check`、`pnpm build` |
| `package` | `ubuntu-latest` | `pnpm build:packages --pack`、`pnpm check:install`、`pnpm check:jsdom` |
| `node` | `ubuntu-latest` | Vitest の Node と happy-dom |
| `chromium` | `ubuntu-latest` | Vitest の Chromium |
| `firefox` | `ubuntu-latest` | Vitest の Firefox（`*.all.test.jsx`） |
| `webkit` | **`macos-latest`** | Vitest の WebKit（`*.all.test.jsx`） |

- 1 つが失敗しても、ほかは最後まで動かす（`fail-fast: false`）。失敗を 1 回で全部見るため
- `--shard` は使わない。`chromium` が一番長くなるはずなので、5 分を超えたら、まず React 版と Hono 版の 2 ジョブに分ける
- npm への公開は、今までどおり手元で行う。ワークフローに npm の権限を持たせない

### ブラウザとパッケージのキャッシュ

- **ブラウザはキャッシュしない。** Playwright の推奨に合わせる。必要なブラウザだけを `playwright install --with-deps chromium` のように入れる
- 入れる時間を計測して 1 分の目標に響くなら、Playwright のバージョンをキーにして `~/.cache/ms-playwright`（macOS は `~/Library/Caches/ms-playwright`）をキャッシュする。その場合も、Linux では `playwright install-deps` が毎回必要
- Chromium は `--only-shell` を付けると、画面のある Chromium を省ける。手元の Mac にはこれしか入っておらず、Vitest はそれだけで動いた
- pnpm のパッケージは、`actions/setup-node` の `cache: pnpm` でキャッシュする

### `--changed` の注意点

試作（`worktree-test-slim` の 20f75d9）の `vitest.config.ts` で、ワークフローを作る前に確認すること。

1. **コンポーネントの CSS**: `forceRerunTriggers` には、`packages/styles/*.css` と、`components/` の直下、`popup/` だけがある。`popover/popover.css` などは入っていない。`@design-css/styles/popover.css` は `@import` を並べたファイルなので、変更をたどれるかを確認する。たどれなければ `**/packages/styles/**/*.css` に広げる
2. **変換と生成**: `scripts/lib/to-hono.mjs` を変えても、生成されたファイルが変わらなければテストは選ばれない。変換のテストが `to-hono.mjs` を直接 import していれば、そのテストは選ばれる
3. **依存の更新**: Vitest は `node_modules` の変更をたどらない。`package.json` が変われば全部動くが、`pnpm-lock.yaml` だけの変更では動かない。`**/pnpm-lock.yaml` を足す
4. **ファイルを読むだけのテスト**: `readFileSync` で読んだファイルはたどれない

### 時間の見込み

GitHub のランナーでは計測していないので、時間は書かない。手元の Mac の結果（240 件で 25 秒）を、そのまま当てはめることはできない。ワークフローを作ったら、最初の数回で、準備（インストール）とテストの時間を分けて記録し、目標（普段 1 分、全部で 5 分）と比べる。

## 判断に迷ったもの

1. **普段も Firefox と WebKit を動かすか。** 無料で、同時実行数にも余裕がある。ただし macOS は待ち時間が読めず、失敗に気づくのが遅いと普段の 1 分の目標から外れる。案では公開の前だけにした
2. **#14・#15・#17 を Chromium に移せるか。** `mousedown` を送ってから `element.click()` を呼ぶと、Chromium でもボタンにフォーカスが移らない状態を作れる（check-dialog「押してもフォーカスが動かないブラウザ」と同じ方法）。#15 はすでにこの方法の確認があるので、Chromium に主なものを置き、macOS の WebKit に 1、2 件を残す形でもよい
3. **#6 を Chromium に移せるか。** 押した時刻を書き換えたイベントを送れば、待ち時間なしで確認できる可能性がある。試していないので 5 にした。今の確認は、負荷が高いと失敗することがある（check-press は全体の実行で 2 件失敗し、やり直した 3 回は成功）
4. **#11 と J を happy-dom にするか。** 見ているのは属性と style だけだが、Toast は popover を使うので 4 にした
5. **#38 を静的にするか。** 「`:has()` の中で属性を子孫として調べる」書き方を check:css で禁止すれば、Firefox を動かさずに防げる。ただし問題のない `:has()` も多く、例外の指定が増える
6. **#42 の jsdom。** happy-dom とは足りない機能が違うので、置き換えずに今の `check:jsdom` を残す案にした
