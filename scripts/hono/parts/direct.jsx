// 状態を signal でそのまま渡す部品の見本（入力欄は form-direct.jsx）。React では、ふつうの状態を渡す
import {
  Alert,
  Avatar,
  Badge,
  Button,
  FileUpload,
  IconButton,
  Pagination,
  Progress,
  Sidebar,
  Steps,
  Timeline,
} from "ui";
import { useDirect } from "lib";

const image = (color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${color}"/></svg>`)}`;

function Buttons() {
  const [loading, setLoading] = useDirect(false);
  const [disabled, setDisabled] = useDirect(false);
  const [last, setLast] = useDirect("");
  return (
    <main>
      <Button loading={loading} disabled={disabled} onClick={() => setLast("保存")}>
        保存
      </Button>
      <IconButton
        label="削除"
        loading={loading}
        disabled={disabled}
        onClick={() => setLast("削除")}
      />
      <Button asChild loading={loading} disabled={disabled} onClick={() => setLast("外側")}>
        <a href="#next" onClick={() => setLast("リンク")}>
          次へ
        </a>
      </Button>
      <button onClick={() => setLoading(true)}>処理中にする</button>
      <button onClick={() => setLoading(false)}>処理中をやめる</button>
      <button onClick={() => setDisabled(true)}>無効にする</button>
      <button onClick={() => setDisabled(false)}>無効をやめる</button>
      <button onClick={() => setLast("")}>消す</button>
      <output>{last}</output>
    </main>
  );
}

function Pages() {
  const [page, setPage] = useDirect(1);
  const [count, setCount] = useDirect(50);
  const [fixed] = useDirect(2);
  return (
    <main>
      <Pagination.Root
        aria-label="ボタン"
        page={page}
        count={count}
        onPageChange={({ page }) => setPage(page)}
      />
      <Pagination.Root
        aria-label="リンク"
        page={page}
        count={count}
        getPageUrl={({ page }) => `#page-${page}`}
      />
      <Pagination.Root aria-label="断る" page={fixed} count={count} onPageChange={() => {}} />
      <Pagination.Root aria-label="範囲" page={page} count={count}>
        <Pagination.Context>
          {({ pageRange, count }) => (
            <p>
              {count} 件中 {pageRange.start + 1}〜{pageRange.end} 件
            </p>
          )}
        </Pagination.Context>
      </Pagination.Root>
      <button onClick={() => setPage(4)}>4 ページ目に移動</button>
      <button onClick={() => setCount(20)}>20 件にする</button>
    </main>
  );
}

function Shows() {
  const [value, setValue] = useDirect(30);
  const [src, setSrc] = useDirect(image("red"));
  const [current, setCurrent] = useDirect(false);
  const [unread, setUnread] = useDirect(true);
  const [state, setState] = useDirect("current");
  const [tone, setTone] = useDirect("warning");
  return (
    <main>
      <Progress label="取り込み" showValue value={value} />
      <Avatar aria-label="山田" name="山田" src={src} />
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton href="#a" current={current} unread={unread}>
              請求書
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Group>
      </Sidebar.Content>
      <Timeline>
        <Timeline.Item state={state}>承認</Timeline.Item>
      </Timeline>
      <Badge tone={tone}>状態</Badge>
      <Alert tone={tone} title="お知らせ" />
      <button onClick={() => setValue(100)}>100 にする</button>
      <button onClick={() => setValue(null)}>終わりをなくす</button>
      <button onClick={() => setSrc(image("blue"))}>画像を変える</button>
      <button onClick={() => setSrc("data:image/png,x")}>読めない画像にする</button>
      <button onClick={() => setSrc(undefined)}>画像をなくす</button>
      <button
        onClick={() => {
          setCurrent(true);
          setUnread(false);
        }}
      >
        現在のページにする
      </button>
      <button
        onClick={() => {
          setState("done");
          setTone("success");
        }}
      >
        完了にする
      </button>
    </main>
  );
}

function Flow() {
  const [step, setStep] = useDirect(0);
  return (
    <main>
      <Steps steps={["選択", "確認", "完了"]} step={step}>
        <Steps.Content index={0}>
          <button onClick={() => setStep(1)}>次へ</button>
        </Steps.Content>
        <Steps.Content index={1}>
          <button onClick={() => setStep(0)}>戻る</button>
        </Steps.Content>
      </Steps>
      <Steps.Root linear={false} step={step} onStepChange={({ step }) => setStep(step)}>
        <Steps.List aria-label="押して移動">
          {[0, 1].map((index) => (
            <Steps.Item key={index} index={index}>
              <Steps.Trigger>段階 {index + 1}</Steps.Trigger>
            </Steps.Item>
          ))}
        </Steps.List>
      </Steps.Root>
    </main>
  );
}

function Files() {
  const [files, setFiles] = useDirect([]);
  const [disabled, setDisabled] = useDirect(false);
  return (
    <main>
      <FileUpload
        aria-label="領収書"
        name="receipt"
        maxFiles={3}
        disabled={disabled}
        acceptedFiles={files}
        onFileChange={({ acceptedFiles }) => setFiles(acceptedFiles)}
      />
      <button onClick={() => setFiles([])}>空にする</button>
      <button onClick={() => setDisabled(true)}>無効にする</button>
    </main>
  );
}

export const markup = {};
export const scenes = { Buttons, Pages, Shows, Flow, Files };
