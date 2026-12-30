// FileUpload の見本
import { Button, Field, FileUpload } from "ui";
import { classes, useSignal, useState } from "lib";

const describe = (data, name) =>
  data
    .getAll(name)
    .map((value) => `${value.name}(${value.size})`)
    .join(" / ");

const Markup = () => (
  <div>
    <FileUpload aria-label="標準" />
    <FileUpload
      name="files"
      accept="image/*,.pdf"
      maxFiles={3}
      dropzoneText="領収書をドロップ"
      triggerText="領収書を選択"
      {...classes("wide")}
    />
    <Field.Root required invalid>
      <Field.Label>領収書</Field.Label>
      <FileUpload />
      <Field.HelperText>1 件 2 MB まで。</Field.HelperText>
      <Field.ErrorText>選択してください。</Field.ErrorText>
    </Field.Root>
    <Field.Root disabled>
      <Field.Label>無効な欄</Field.Label>
      <FileUpload />
    </Field.Root>
    <FileUpload.Root aria-label="画像" accept="image/*" maxFiles={9}>
      <FileUpload.Trigger emphasis="subtle">画像を添付</FileUpload.Trigger>
      <FileUpload.Context>
        {({ acceptedFiles }) => <p>{acceptedFiles.length} 件</p>}
      </FileUpload.Context>
    </FileUpload.Root>
  </div>
);

/** own は、使う側がファイルを持つ。リセットで中の文字が置き換わらないように、output ではなく span を使う */
const form = (useValue, own) =>
  function Form() {
    const [files, setFiles] = useValue([]);
    const [calls, setCalls] = useState(0);
    const [sent, setSent] = useState("");
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(describe(new FormData(event.currentTarget), "receipt"));
        }}
      >
        <Field.Root>
          <Field.Label>領収書</Field.Label>
          <FileUpload
            name="receipt"
            accept="image/*,.pdf"
            maxFiles={3}
            maxFileSize={2048}
            {...(own ? { acceptedFiles: files } : {})}
            onFileChange={({ acceptedFiles }) => {
              setFiles(acceptedFiles);
              setCalls((count) => count + 1);
            }}
            formatError={(error, file) =>
              error === "FILE_TOO_LARGE" ? `${file.name} は大きすぎます` : undefined
            }
          />
        </Field.Root>
        <Button type="submit">送信</Button>
        <Button type="reset">リセット</Button>
        <span data-testid="files">
          {calls} {files.map((file) => file.name).join()}
        </span>
        <span data-testid="sent">{sent}</span>
      </form>
    );
  };

/** 受け取るだけで、値を変えない */
const Refuse = () => (
  <form>
    <FileUpload
      aria-label="領収書"
      name="receipt"
      maxFiles={3}
      acceptedFiles={none}
      onFileChange={() => {}}
    />
  </form>
);
const none = [];

/** <form action>。React は、送信が終わるとフォームをリセットする */
function Action() {
  const [sent, setSent] = useState("");
  return (
    <form
      action={async (data) => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        setSent((sent) => `${sent}${describe(data, "statement")};`);
      }}
    >
      <FileUpload aria-label="明細" name="statement" accept=".csv" required />
      <Button type="submit">送信</Button>
      <span data-testid="sent">{sent}</span>
    </form>
  );
}

export const markup = { Markup, Form: form(useState, true) };
export const scenes = { Signal: form(useSignal, true), Own: form(useState, false), Refuse, Action };
