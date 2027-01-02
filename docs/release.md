# npm への公開手順

公開するのは `packages/` の 5 つ。

## バージョン

最初のバージョンは **0.1.0**。0.x は、使い方を変える可能性があることを示す番号。実際のアプリでの利用と実機での確認が終わっておらず、Hono 版が使う `hono/jsx/signal` も実験的な機能なので、1.0.0 にはしない。

| 変更 | 上げる桁 | 例 |
|---|---|---|
| 使う側の修正が必要な変更（props・`data-*`・必須の `--ui-*` の変更など） | 2 番目 | 0.1.0 → 0.2.0 |
| それ以外（修正、追加） | 3 番目 | 0.1.0 → 0.1.1 |

5 つを同じバージョンにする。1 つだけを修正した場合も、5 つとも上げて公開する。パッケージ同士は同じバージョンだけを使う指定なので、一部だけを公開すると組み合わせが合わなくなる。

`pnpm set-version 0.1.0` で、5 つの `package.json` と `examples/` をまとめて変える。そろっていないと `pnpm check:deps` が失敗する。公開用の道具（changesets など）は入れない。5 つが常に同じバージョンなので、置き換えだけで足りる。

`examples/` は、`pnpm-workspace.yaml` の `overrides` で、`packages/.tarballs/` の `.tgz` を読み込む。npm に公開する前でも、`.tgz` を作れば新しいバージョンで動く。使う側の修正が必要な変更を含む場合は、`examples/` のコードも同じときに書き換える。CI は `examples/` を動かさないので、手元で `pnpm build` が通ることを確認する。

## 公開前の準備

最初の 1 回だけ必要。

- npm の `@design-css` に公開できるアカウントで、2 段階認証を設定しておく
- GitHub の `ashunar0/design-css` を公開しておく。`package.json` の `repository`・`homepage`・`bugs` が指しているので、ないと npm のページからのリンクが開けない
- `npm view zag-hono-jsx` で、名前がまだ使われていないことを確認する
- 5 つの `package.json` の `private` を外す。ルートの `package.json` の `private` は外さない

## 手順

main で、コミットしていない変更がない状態から始める。

1. バージョンを変える

   ```bash
   pnpm set-version 0.1.0
   pnpm install
   ```

2. チェックをして、公開するファイルを作る

   ```bash
   pnpm check && pnpm build
   pnpm build:packages --pack
   pnpm check:install
   ```

3. 中身を確認する。`dist`・CSS・`package.json`・`README.md`・`LICENSE` と、`styles`・`react`・`hono` の `THIRD_PARTY_LICENSES`（アイコンの形に使った Lucide のライセンス）以外があれば、公開しない

   ```bash
   for file in packages/.tarballs/*.tgz; do echo "$file"; tar tzf "$file"; done
   ```

4. コミットして push する。GitHub の Actions の画面で「公開前のチェック」を実行し、3 つのブラウザのテストを含めて、すべて成功することを確認する

   ```bash
   git commit -am "chore: バージョンを 0.1.0 に上げる"
   git push
   ```

5. ログインし、依存される側から順に公開する。チェックしたファイルと同じものを公開するため、フォルダではなく `.tgz` を指定する

   ```bash
   npm login
   npm publish packages/.tarballs/design-css-core-0.1.0.tgz --access public
   npm publish packages/.tarballs/design-css-styles-0.1.0.tgz --access public
   npm publish packages/.tarballs/zag-hono-jsx-0.1.0.tgz --access public
   npm publish packages/.tarballs/design-css-react-0.1.0.tgz --access public
   npm publish packages/.tarballs/design-css-hono-0.1.0.tgz --access public
   ```

   `@design-css/*` は、`--access public` がないと非公開のパッケージとして扱われ、公開に失敗する。

6. リポジトリの外の空のフォルダに `npm install @design-css/react @design-css/styles react react-dom` で入れ、README の例が動くことを確認する

7. 公開したコミットにタグを付けて push し、GitHub Release を作る。使う側の修正が必要な変更がある場合は、書き換え方も書く

   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   gh release create v0.1.0 --verify-tag --title v0.1.0 --notes-file <リリースノートのファイル>
   ```

## 途中で失敗した場合

公開できたものはそのままにし、残りを続けて公開する。同じバージョンは上書きできない。中身に問題が見つかった場合は、修正して次のバージョン（0.1.1）を 5 つとも公開し、問題のあるバージョンは `npm deprecate` で非推奨にする。

## 動作確認の範囲

`pnpm check:install` は、手元だけで動くレジストリを立て、`.tgz` を npm・yarn・bun・pnpm で空のフォルダに入れる。公開後と同じく、バージョンの指定だけで入れるので、パッケージ同士の依存の書き間違いも見つかる。それぞれの README の例を取り出して、型の確認とビルドもする。npm には何も送信しない。

yarn は `nodeLinker: node-modules` で確認している。Plug'n'Play は確認していない。
