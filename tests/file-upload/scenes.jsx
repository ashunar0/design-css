// FileUpload の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { FileUpload } from "#ui/file-upload";

const describe = (data) =>
  data
    .getAll("receipt")
    .map((file) => `${file.name}(${file.size})`)
    .join();

/** ファイルは部品に任せる。送信した内容を、すべて記録する */
export function Form() {
  const [sent, setSent] = useState([]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = describe(new FormData(event.currentTarget));
        setSent((all) => [...all, data]);
      }}
    >
      <FileUpload
        aria-label="領収書"
        name="receipt"
        accept="image/*,.pdf"
        maxFiles={3}
        maxFileSize={2048}
        formatError={(error, file) =>
          error === "FILE_TOO_LARGE" ? `${file.name} は大きすぎます` : undefined
        }
      />
      <button type="submit">送信</button>
      <button type="reset">リセット</button>
      {/* output は、リセットで中の文字が置き換わる */}
      <p role="status">{sent.join(" / ")}</p>
    </form>
  );
}

export const Disabled = () => <FileUpload aria-label="領収書" disabled />;

const none = [];
/** 使う側が値を持ち、変更を断る */
export function Refused() {
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <FileUpload
        aria-label="領収書"
        maxFiles={3}
        acceptedFiles={none}
        onFileChange={() => setCalls((count) => count + 1)}
      />
      <p role="status">{calls}</p>
    </div>
  );
}

/** 使う側が値を持ち、受け取った変更を記録する */
export function Controlled() {
  const [files, setFiles] = useState([]);
  const [log, setLog] = useState([]);
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(describe(new FormData(event.currentTarget)));
      }}
    >
      <FileUpload
        aria-label="領収書"
        name="receipt"
        accept=".pdf"
        maxFiles={2}
        maxFileSize={2048}
        acceptedFiles={files}
        onFileChange={({ acceptedFiles, rejectedFiles }) => {
          setFiles(acceptedFiles);
          const names = [acceptedFiles, rejectedFiles.map(({ file }) => file)].map((list) =>
            list.map((file) => file.name).join(),
          );
          setLog((all) => [...all, names.join(" | ")]);
        }}
      />
      <button type="button" onClick={() => setFiles((all) => all.slice(1))}>
        先頭を外す
      </button>
      <button type="submit">送信</button>
      <p role="status">{sent}</p>
      <p data-testid="changes">{log.join(" / ")}</p>
    </form>
  );
}

/** <form action>。React は、送信が終わるとフォームをリセットする */
export function Action() {
  const [sent, setSent] = useState([]);
  return (
    <form
      action={async (data) => {
        await Promise.resolve();
        setSent((all) => [...all, describe(data)]);
      }}
    >
      <FileUpload aria-label="領収書" name="receipt" required />
      <button type="submit">送信</button>
      <p role="status">{sent.join(" / ")}</p>
    </form>
  );
}
