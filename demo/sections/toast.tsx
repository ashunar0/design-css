import { Button, Dialog, Toaster, toaster } from "@design-css/react";
import { Item } from "../item";

const save = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 2000);
  });

export function ToastSection() {
  return (
    <section>
      <h2>Toast</h2>
      <Item title="種類">
        <div className="row">
          <Button
            emphasis="outline"
            onClick={() => toaster.create({ title: "下書きを保存しました" })}
          >
            標準
          </Button>
          <Button
            emphasis="outline"
            onClick={() => toaster.success({ title: "請求書を送付しました" })}
          >
            成功
          </Button>
          <Button
            emphasis="outline"
            onClick={() =>
              toaster.error({
                title: "保存できませんでした",
                description: "通信環境を確認して、もう一度お試しください。",
              })
            }
          >
            エラー
          </Button>
          <Button
            emphasis="outline"
            onClick={() => toaster.warning({ title: "未入力の項目があります" })}
          >
            注意
          </Button>
          <Button
            emphasis="outline"
            onClick={() => toaster.info({ title: "1月5日にメンテナンスを実施します" })}
          >
            お知らせ
          </Button>
          <Button
            emphasis="outline"
            onClick={() =>
              toaster.promise(save, {
                loading: { title: "保存しています" },
                success: { title: "保存しました" },
              })
            }
          >
            処理中
          </Button>
        </div>
      </Item>
      <Item title="操作">
        <div className="row">
          <Button
            emphasis="outline"
            onClick={() =>
              toaster.create({
                title: "請求書を削除しました",
                action: {
                  label: "元に戻す",
                  onClick: () => toaster.create({ title: "元に戻しました" }),
                },
              })
            }
          >
            元に戻すボタン付き
          </Button>
        </div>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">共有設定</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>共有設定</Dialog.Title>
              <Dialog.Footer>
                <Button onClick={() => toaster.success({ title: "リンクをコピーしました" })}>
                  リンクをコピー
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Toaster />
    </section>
  );
}
