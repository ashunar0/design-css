import { useActionState, useRef, useState } from "react";
import { Button, Field, FileUpload } from "@design-css/react";
import { focusFirstInvalid } from "@design-css/react/functions";
import { Item } from "../item";

const describe = (data: FormData, name: string) =>
  data
    .getAll(name)
    .map((value) => (value instanceof File ? `${value.name}(${value.size})` : value))
    .join(" / ");

/** 使う側が値を持ち、送信するときに検証する */
function ExpenseForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  return (
    <form
      noValidate
      data-testid="file-form"
      style={{ display: "grid", gap: "1rem" }}
      onSubmit={(event) => {
        event.preventDefault();
        setError(files.length ? "" : "領収書を選択してください。");
        if (files.length) setSent(describe(new FormData(event.currentTarget), "receipt"));
        else focusFirstInvalid(event.currentTarget);
      }}
    >
      <Field.Root required invalid={!!error}>
        <Field.Label>
          領収書
          <Field.RequiredIndicator />
        </Field.Label>
        <FileUpload
          name="receipt"
          accept="image/*,.pdf"
          maxFiles={3}
          maxFileSize={2 * 1024 * 1024}
          acceptedFiles={files}
          onFileChange={({ acceptedFiles }) => {
            setFiles(acceptedFiles);
            setError("");
          }}
        />
        <Field.HelperText>画像か PDF を 3 件まで。1 件 2 MB まで。</Field.HelperText>
        <Field.ErrorText>{error}</Field.ErrorText>
      </Field.Root>
      <div className="row">
        <Button type="submit">領収書を送信</Button>
        <Button type="reset" emphasis="outline">
          領収書をリセット
        </Button>
      </div>
      <output data-testid="file-sent">{sent}</output>
    </form>
  );
}

/** 送信に失敗しても、選択したファイルを残す */
function ActionForm() {
  const count = useRef(0);
  const [result, action] = useActionState(async (_: string, data: FormData) => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return `${++count.current} 回目: ${describe(data, "statement")}`;
  }, "");
  return (
    <form action={action} data-testid="file-action" style={{ display: "grid", gap: "1rem" }}>
      <Field.Root required>
        <Field.Label>
          明細ファイル
          <Field.RequiredIndicator />
        </Field.Label>
        <FileUpload name="statement" accept=".csv,text/csv" />
      </Field.Root>
      <div>
        <Button type="submit">明細を送信</Button>
      </div>
      <output data-testid="file-action-result">{result}</output>
    </form>
  );
}

export function FileUploadSection() {
  return (
    <section id="file-upload">
      <h2>FileUpload</h2>
      <Item title="フォームでの送信">
        <ExpenseForm />
      </Item>
      <Item title="1 件だけの選択">
        <ActionForm />
      </Item>
      <Item title="状態">
        <div className="fields">
          <Field.Root invalid>
            <Field.Label>エラーのある欄</Field.Label>
            <FileUpload />
            <Field.ErrorText>ファイルを選択してください。</Field.ErrorText>
          </Field.Root>
          <Field.Root disabled>
            <Field.Label>無効な欄</Field.Label>
            <FileUpload />
          </Field.Root>
        </div>
      </Item>
      <Item title="組み立てる書き方">
        <FileUpload.Root aria-label="添付する画像" accept="image/*" maxFiles={9}>
          <FileUpload.Trigger emphasis="subtle">画像を添付</FileUpload.Trigger>
          <FileUpload.Context>
            {({ acceptedFiles, clearFiles }) =>
              acceptedFiles.length > 0 && (
                <div className="row">
                  {acceptedFiles.length} 件を添付
                  <Button size="sm" emphasis="ghost" onClick={clearFiles}>
                    すべて削除
                  </Button>
                </div>
              )
            }
          </FileUpload.Context>
        </FileUpload.Root>
      </Item>
    </section>
  );
}
