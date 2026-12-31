# テストの環境

## 要約

- テストごとに環境を選ぶ。計算・変換・サーバーの HTML は Node.js、signal の土台と描き直しの回数は happy-dom、操作と見た目は本物のブラウザで動かす。
- **フォーカス・CSS・一覧や Dialog の開閉は、happy-dom に置かない。** わざと壊した確認で、Chromium が失敗した 15 件のうち、happy-dom で失敗したのは 1 件だけだった。
- happy-dom の速さの利点は、まとめて動かすと小さい（240 件で 16 秒、Chromium は 25 秒）。迷ったら Chromium に置く。
- 同じテストファイルを、React 版と Hono 版のそれぞれに対して動かす。
- `vitest run --changed` は、React 版だけ・Hono 版だけ・コンポーネントの CSS の変更で、関係するテストだけを選ぶ。core の変更では、関係しないコンポーネントも選ばれる。
- 今のチェックで使っている操作は、試した範囲ではすべて Vitest で書けた。読み込み直しなど一部は、別のページを開くコマンドが必要になる。

## 環境の選び方

上から順に、確認したい内容を正しく確認できる最初の環境を選ぶ。

| 環境 | ファイル名 | 置くもの | 見本 |
|---|---|---|---|
| 静的なチェック | （`pnpm check`） | 型、CSS の規則、生成した Hono 版の一致 | 既存のもの |
| Node.js | `*.node.test.{ts,js}` | 数と日付の解釈、ページ番号の計算、変換スクリプトの入力と出力 | `tests/core/`、`tests/convert/` |
| Node.js（React 版と Hono 版） | `*.server.test.jsx` | サーバーで作る HTML | `tests/tabs/tabs.server.test.jsx` |
| happy-dom | `*.dom.test.jsx` | signal の土台、描き直しの回数、属性 | `tests/state/`、`tests/tabs/tabs.hono.dom.test.jsx` |
| Chromium | `*.test.jsx` | フォーカス、キー、マウス、位置、CSS、開閉、日本語の変換 | （`*.all.test.jsx` と同じ書き方） |
| Chromium・Firefox・WebKit | `*.all.test.jsx` | 基本の操作、ブラウザで差が出たもの | `tests/tabs/tabs.all.test.jsx` |

`*.hono.*` か `*.react.*` を名前に挟むと、片方だけで動く（例: `tabs.hono.dom.test.jsx`）。

## テストの書き方

- 見本の画面は `scenes.jsx` に置き、React 版と Hono 版で共有する。違いは次の名前で吸収する。

  | 名前 | React 版 | Hono 版 |
  |---|---|---|
  | `#ui/tabs` | `packages/react/src/components/tabs` | `packages/hono/src/generated/components/tabs` |
  | `#jsx` | `react` | `hono/jsx` |
  | `#lib` | `tests/lib/react.js` の `mount` | `tests/lib/hono.js` の `mount` |
  | `#server` | `tests/lib/react-server.js` の `toHtml` | `tests/lib/hono-server.js` の `toHtml` |

- 全コンポーネントをまとめた `@design-css/react` や `@design-css/hono` は読み込まない。どのコンポーネントを変えても、そのテストが選ばれるため。
- CSS は、使う側と同じ `@design-css/styles/〇〇.css` を読み込む。Vitest の `--changed` は CSS の `@import` の先をたどらないので、`tests/lib/css-entries.ts` で JavaScript の import に展開している。
- コンソールのエラーと警告は、すべての環境でテストの失敗になる（`tests/lib/setup.js`）。ファイルを読み込むときの出力は、最初のテストの失敗になる。
- サーバーの HTML から動き始めるテストは、`commands.serverHtml(ファイル, 名前)` で HTML を作り、`mount(見本, html)` に渡す。
- Hono 版の後始末に `render(null)` を使わない。コンポーネントの後始末が動かず、次のテストにイベントの登録が残る。`mount` は対応済み。

## 実行方法

Node.js 22.12 以上が必要（22 系・24 系・26 以上）。

```bash
pnpm exec vitest run --changed            # 変更に関係するテストだけ
pnpm exec vitest run                      # 全部
BROWSERS=chromium pnpm exec vitest run    # ブラウザを絞る
pnpm exec vitest run --project=hono-dom   # 環境を絞る
```

## 設定で決めていること

- **依存の事前変換**: Vite は、npm の依存を最初に変換して `node_modules/.vite` に残す。あとから別の依存が見つかると、ページが読み込み直され、テストが失敗する。Tabs だけを動かしたあとに Menu のテストを足す、といった場合に起きる。`packages/*/package.json` の dependencies をすべて先に変換するので、コンポーネントが使うパッケージを足しても、設定の変更は要らない。
- **時間切れ**: 負荷が高いときに失敗しないよう、標準より長くした。操作は 15 秒、`expect.poll` と `expect.element` は 10 秒（標準は 1 秒）、テスト 1 件は、ブラウザを使わないものも含めて 60 秒。
- **同時に動かす数**: 4。標準の数では、Firefox が接続の時間切れで動かないことがあった。4 では、Firefox の 95 件を 2 回動かし、失敗はなかった（ロードアベレージ 15〜23、92 秒と 86 秒）。Firefox だけ並列をやめる設定は入れていない。
- **`mount`**: React 版も、戻る前に描画を終える。「まだ表示しない」の確認が、描画の前に通ることはない。サーバーの HTML から始める場合は、描画の完了を待つ。

## 移行の途中で計測した時間

2026-12-31 に、4 人の途中のブランチと list-fixes を一時的にまとめて計測した。省電力用のコア 6 つで、ほかの作業と同時に動かした（ロードアベレージ 16〜21）。各条件は 1 回しか計測していないので、おおよその値として扱う。全員が終わったら計測し直す。

### 全体（820 件、3 ブラウザ）

| 同時に動かす数 | 時間 | 結果 |
|---|---|---|
| 標準 | 279 秒 | 733 件だけ実行し、1 件失敗。Firefox は接続の時間切れで 1 件も動かなかった |
| 4 | 225 秒 | すべて通過 |
| 4、動きを減らす設定 | 235 秒 | 2 件失敗（Dialog を閉じる途中で開き直すテスト） |

目標の 5 分以内には、4 にすれば収まる見込み。

### `--changed`（Chromium だけ、同時に動かす数は標準）

| 変更したファイル | 件数 | 時間 |
|---|---|---|
| React 版の `tabs.tsx` | 7 | 9 秒 |
| Hono 版の `select.tsx` | 74 | 37 秒 |
| React 版の `select.tsx` | 82 | 141 秒（1 件失敗） |
| React 版の `button.tsx` | 148 | 160 秒（1 件失敗） |
| core の `tabs-behavior.ts` | 448 | 176 秒（3 件失敗） |

目標の 1 分以内に収まらないものがある。失敗の原因はすべて時間切れ。core は、Tabs の処理を変えただけで、Chromium で動かす 646 件のうち 448 件が動く。

### 時間のかかるテスト（全体を 4 で動かしたとき）

| 秒 | 環境 | テスト |
|---|---|---|
| 14.8 | React・Firefox | file-upload: 2 回に分けて選択すると足され、一覧と同じファイルを送信する |
| 8.0 | React・Firefox | combobox: クリックで開いて選択し、Esc で閉じる |
| 7.7 | React・Firefox | demo/invoices: キーボードだけで進められる |
| 7.7 | React・Chromium | demo/invoices: 同上 |
| 7.6 | React・Firefox | input: Input に入力した文字が残り、変更が届く |
| 7.6 | React・Chromium | table: 固定した列の下を通る列が、透けて見えない |
| 7.0 | React・Chromium | demo/narrow: 390px の幅で横にはみ出さない |
| 6.9 | React・Firefox | number-input: 欄を離れると桁区切りを付ける |
| 6.6 | React・Node.js | html/same-html: サーバーの HTML が、React 版と Hono 版で同じ |
| 6.5 | React・Firefox | radio-group: クリックと矢印キーで選択する |
| 5.9 | Hono・WebKit | date-picker: マウスで選択し、外側のクリックと Esc で閉じる |
| 5.6 | React・Firefox | switch: Space とラベルで切り替わる |
| 5.6 | React・happy-dom | jsdom: 確認画面の全体を表示できる |
| 5.5 | React・Chromium | focus-ring: 枠が標準のままのコンポーネントがない |
| 5.4 | Hono・Firefox | date-picker: マウスで選択し、外側のクリックと Esc で閉じる |
| 5.1 | React・Chromium | date-picker: Dialog の中では、カレンダーだけが閉じる |
| 5.1 | React・Firefox | focus-ring: 枠が標準のままのコンポーネントがない |
| 4.8 | Hono・WebKit | focus-return: Popover の中のボタンから開く |
| 4.6 | Hono・Firefox | focus-return: Menu の項目から開く |
| 4.5 | Hono・WebKit | select: マウスで開いて選択し、外側を押すと閉じる |

中央値は 0.4 秒で、3 秒を超えたのは 48 件。順位は負荷で大きく変わる。

### 短くする案

1. **同時に動かす数を 4 にする（ab041d2 で設定済み）。** 標準では、使えるコアより多くのブラウザと Node.js を同時に動かすので、互いに遅くなる。Select など 117 件の実行時間の合計は、標準の 178〜221 秒が 121 秒になった。`--changed` での効果と、GitHub Actions での適切な数は計測していない。
2. **Node.js のテストも、時間切れを 60 秒にする（ab041d2 で設定済み）。** 標準の 5 秒では、`same-html` が 3 回失敗した。短くはならないが、負荷による失敗を防ぐ。
3. **focus-return の Firefox を減らせるか検討する。** 11 件を React 版と Hono 版の両方で、3 ブラウザで動かしている。Firefox の分は、読み込みを含めて延べ 53 秒。コメントにある不具合は Safari のものが多い。担当の list-overlays が判断する。
4. **core の読み込みを分ける。** core を変更したときに動くテストを減らす。次の手順で計測してから決める。

採用しない案:

- **動きを減らす設定**: 標準の数で動かすと、Select などの合計が約半分になった。しかし、全体を 4 で動かすと短くならず、アニメーションのテストが失敗する。
- **`isolate: false`**: ブラウザを使わない 254 件が 32 秒から 21 秒になった。テストの間で状態が残り、順番によって結果が変わるおそれがあるので、時間が足りないときだけ検討する。
- **待ち方の変更**: 固定の時間で待つ箇所はほとんどなく、最長で 0.25 秒。
- **ファイルの分割**: 一番長い date-picker でも 38 秒で、全体の時間を決めていない。

### core の読み込みを分けるかを決めるための計測手順

全員のテストがそろい、ほかの作業が止まってから行う。

1. 未コミットの変更がないことを確認する。
2. 使うコンポーネントが少ない `packages/core/src/tabs/tabs-behavior.ts` と、多い `packages/core/src/lib/split-props.ts` を、1 つずつ次のように計測する。

   ```bash
   f=packages/core/src/tabs/tabs-behavior.ts
   echo '// 計測' >> $f
   BROWSERS=chromium pnpm vitest list --changed --filesOnly | wc -l   # ファイルの数
   ~/.local/share/ui-base-swap/slot.sh pnpm test:changed              # 件数と時間
   git restore $f
   ```

3. `@design-css/core/internal` の読み込みを、使うファイルへの直接の読み込みに一時的に変え、同じ計測をする。今は React 版と Hono 版の 54 ファイルが `internal` を読み込んでいる。
4. `tabs-behavior.ts` の件数と時間が大きく減り、1 分以内に収まるなら、分ける。

## `--changed` の確認結果

1 ファイルずつ変更して、選ばれたテストを確認した。Tabs の試作だけがある状態での結果。

| 変更したファイル | 選ばれたテスト |
|---|---|
| React 版の `tabs.tsx`・`lib/state.ts` | React 版だけ（ブラウザ、サーバー） |
| Hono 版の生成した `tabs.tsx`・`lib/state.ts` | Hono 版だけ（ブラウザ、サーバー、happy-dom） |
| core の `tabs-behavior.ts` | React 版と Hono 版の Tabs |
| core の `parse-number.ts` | Node.js のテストと、**関係のない Tabs** |
| `components/tabs/tabs.css` | Tabs のブラウザのテスト |
| `components/dialog/dialog.css` | なし（Dialog のテストがまだないため。Tabs が選ばれないのは正しい） |
| `button.css`・`popup.css`・`options.css` など、ほかのコンポーネントも使う CSS | それを使うコンポーネントのブラウザのテスト（Dialog・Combobox・Popover の一時的なテストで確認） |
| `defaults.css`・`part.css`・`missing-base.css` | ブラウザのテスト全部。CSS を読み込まない Node.js と happy-dom は選ばれない |
| `packages/styles/entries/` の CSS、`pnpm-lock.yaml` | 全部（設定で指定した） |
| `scripts/lib/to-hono.mjs` | 変換のテスト。生成したファイルが変われば、Hono 版のテストも選ばれる |
| `vitest.config.ts`、`package.json` | 全部 |

- **core の読み込みを分けると絞れる。** core は `@design-css/core/internal` にまとまっていて、どのファイルを変えても 42 個中 25 個のコンポーネントに影響する。`@design-css/core/internal/〇〇` に分けると、`parse-date.ts` の変更で Tabs は選ばれなくなった（一時的に変更して確認し、元に戻した）。公開するパッケージの `exports` にも関わるので、実施するかは別に決める。
- `packages/zag-hono-jsx` の変更は、それを使うコンポーネントのテストがまだないので確認していない。

## 時間

### 測った値

Mac の省電力コアで動かした（`slot.sh`）。普通に動かすより遅い。

| 内容 | 時間 |
|---|---|
| Node.js・サーバー・happy-dom の見本、19 件 | 3 秒 |
| Tabs の基本の操作、React 版と Hono 版、3 ブラウザ、36 件 | 15 秒 |
| Tabs の React 版だけを変更、3 ブラウザ、18 件 | 11 秒 |

同じテスト（Tabs・Select・Menu）を、環境だけを変えて比べた。

| | happy-dom | Chromium |
|---|---|---|
| 20 件（2 ファイル）の合計 | 3 秒 | 11 秒 |
| 240 件（24 ファイル）の合計 | 16 秒 | 25 秒 |
| 240 件のときの 1 件の時間（中央値） | 0.12 秒 | 0.35 秒 |

Dialog や入れ子の Menu を含む操作の多いテストは、Chromium で 48 件に 23 秒かかった（Firefox と WebKit を同時に動かした状態）。

### 時間を減らせる設定

| 設定 | 結果 | 採用 |
|---|---|---|
| ファイルを並列に動かす（標準） | 48 件で、1 ページずつは 86 秒、6 ページは 23 秒 | する |
| Browser Mode の `maxWorkers` を 6 から 10 に増やす | 24 秒と 22 秒。ほかの計測と同時に動いていたので参考値 | しない（標準のまま） |
| Browser Mode の `isolate: false` | 23 秒と 24 秒で、変わらない | しない |
| happy-dom の `pool: "threads"` と `isolate: false` | 15 秒が 10 秒になった。参考値（同上） | しない。テストの間で状態が残る |
| `experimental.recordDependencies` | 試していない | 件数が増えてから検討 |

### 見込み（推測）

- 普段の差分実行: コンポーネント 1 つの変更なら 30 秒以内。core の変更では 25 個のコンポーネントのテストが動くので、読み込みを分けないと 1 分を超える可能性が高い。
- 全部: 1 件あたり 0.1〜0.5 秒として、ブラウザのテスト 800 件で 1 分半〜7 分。5 分に収めるには、GitHub Actions で React 版と Hono 版、ブラウザごとに分ける。800 件は仮の数で、CI での速さは測っていない。

## 軽い環境での見逃し

### わざと壊した確認

Tabs・Select・Menu の 20 件と signal の 1 件に対して、次の 3 か所を同時に壊した。happy-dom には、`showPopover` などの代わりの関数を足した。

| 壊した内容 | happy-dom | Chromium・WebKit |
|---|---|---|
| CSS で、タブを押せなくする | **通る** | 失敗する |
| 一覧を最前面に表示する処理を消す | **通る** | 失敗する |
| Hono 版で、signal の変更のたびにコンポーネントを描き直す | 失敗する | 失敗する |

### happy-dom と jsdom の違い

| | happy-dom 21.0.4 | jsdom 31.3.0 |
|---|---|---|
| Tabs | 通る | 通る |
| Select・Menu（そのまま） | `showPopover` がなく、エラーになる | 失敗が多い |
| Select・Menu（代わりの関数を足した場合） | 通る | キー操作が失敗 |
| Dialog | 正しいコードでも失敗 | 正しいコードでも失敗 |

どちらにも `showPopover` がない。jsdom には `ResizeObserver` もない。エラーが起きたとき、React 版はテストが失敗する。Hono 版はテストが通過と表示され、Vitest が「Unhandled Errors」として実行全体を失敗にする。テストごとの結果だけを見ると、気づかない。軽い環境は happy-dom にする。今の `check:jsdom` は、使う側のアプリが jsdom でテストしても失敗しないことの確認なので、目的が違う。

### 軽い環境に置けないもの

- 要素が押せるか（ほかの要素に隠れる、`pointer-events`、画面の外）
- Tab での移動、Dialog の背面に移らないこと、閉じたあとに戻るフォーカス
- ブラウザの差（Safari ではボタンを押してもフォーカスが移らない、など）
- 最前面への表示、位置、アニメーションの終了
- 日本語の変換、長押し、ダブルクリック

WebKit の Browser Mode でも、ボタンを押したときにフォーカスは移らなかった。Safari のこの動きは、Vitest でも確認できる。

## Browser Mode で書きにくいもの

「確認」は、短いテストを書いて動かした結果。

| 内容 | 書き方 | 確認 |
|---|---|---|
| 長押し、ダブルクリック、Shift+Tab | `userEvent.keyboard("{Enter>6/}")`、`dblClick`、`{Shift>}{Tab}{/Shift}` | 3 ブラウザ |
| マウスを押したままにする | Playwright の `mouse.down` を呼ぶコマンド | 3 ブラウザ |
| 日本語の変換 | `cdp()` の `Input.imeSetComposition` | Chromium だけ（今のチェックと同じ） |
| タイムゾーン | `cdp()` の `Emulation.setTimezoneOverride`。Firefox と WebKit は、`contextOptions` に `timezoneId` を指定した project を分ける | Chromium の `cdp()` と、`timezoneId` を指定して新しく開いたページ（3 ブラウザ）。project を分ける形は未確認 |
| 動きを減らす設定 | `cdp()` の `Emulation.setEmulatedMedia` | Chromium |
| タッチ | `contextOptions` に `hasTouch` を指定した project と、Playwright の `tap` を呼ぶコマンド | 3 ブラウザ。`isMobile` は未確認 |
| 画面の幅 | `page.viewport(390, 844)` | 3 ブラウザ |
| フレームの遅れ | `requestAnimationFrame` を差し替える | 3 ブラウザ |
| 読み込み直し、ページの移動 | テストのページでは行わず、別のページを開くコマンドで操作する | 3 ブラウザ（読み込み直しだけ） |
| 離脱の警告 | `beforeunload` を発火させ、`defaultPrevented` を確認する。実際の確認画面は、別のページで開く | 前半だけ |
| クリップボード | 同時に動くページで共有されるので、`writeText` を差し替えるか、順番に動かす | 共有されることを Chromium で確認 |
| 画面の画像の比較（Table の透け） | 未確認。今のチェックを残し、最後に移す | なし |

フォーカス、キー、マウスは、8 ページを同時に動かしても影響し合わなかった（3 ブラウザ）。

## signal の土台と変換のテスト

| 対象 | 環境 | 内容 |
|---|---|---|
| `scripts/lib/to-hono.mjs` | Node.js | 短いコードを渡し、包む所と包まない所、変換できない書き方のエラーを確認する |
| 生成した Hono 版の全ファイル | 静的なチェック | 今の `pnpm check:hono` を続ける |
| `packages/hono/src/lib/state.ts` | happy-dom | 関数ごとに、値の更新、描き直しの回数、後始末を確認する |
| `packages/zag-hono-jsx` | happy-dom | 今の 12 件のうち 11 件が、そのままの内容で通った。「属性の書き換え」の 1 件は happy-dom で結果が違うので、Chromium に置く |
| `use-text-value.ts`、`use-form-reset.ts` | Chromium | 入力欄の値、日本語の変換、フォームのリセットを使うため |
| 各コンポーネントに signal を渡す | happy-dom（開閉しないもの）、Chromium（開閉するもの） | 値が反映されること、描き直しが 0 回であること |
| サーバーの HTML から動き始める | 3 ブラウザ | 基本の操作のファイルに 1 件ずつ置く |

描き直しの回数は、`window.renderNames` に入るコンポーネントの名前で確認する。使う側のコンポーネントだけを数えると、中のコンポーネントの描き直しを見逃す。最初の試作では実際に見逃した。

## 未確認の内容

- GitHub Actions での実行と時間
- 過去の修正を戻したときに、新しいテストで見つかるか
- `isMobile`、画面の画像の比較、ページの移動
- Tabs の「押したタブにフォーカスを移す処理」が必要か。消しても WebKit のテストは通った。タブには `tabindex` があり、WebKit では `tabindex` のあるボタンは押すとフォーカスが移るため。実際の Safari では確認していない
