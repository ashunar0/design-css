// SegmentGroup の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { SegmentGroup } from "#ui/segment-group";
import { Form, readOnly } from "../field/form";

const views = [
  { label: "一覧", value: "list" },
  { label: "カード", value: "card" },
  { label: "カレンダー", value: "calendar" },
];
const Views = (props) => <SegmentGroup items={views} {...props} />;

export const Basic = () => <Views label="表示" name="view" defaultValue="list" size="sm" />;

export function Controlled() {
  const [view, setView] = useState("card");
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Views label="使う側が持つ" value={view} onChange={(event) => setView(event.target.value)} />
      <Views label="断る" value="card" onChange={() => setCalls((count) => count + 1)} />
      <output data-testid="value">{`${view} ${calls}`}</output>
    </div>
  );
}

export const States = () => (
  <div>
    <Views label="無効" defaultValue="list" disabled />
    <Views label="固定" defaultValue="list" {...readOnly(true)} />
    <Views label="エラー" invalid />
  </div>
);

/** 直接使う。disabled と readOnly は Field から受け取る */
export const InField = () => (
  <Form>
    <Field.Root required invalid>
      <Field.Label>端数処理</Field.Label>
      <Views name="required" />
      <Field.HelperText>次回から反映されます。</Field.HelperText>
      <Field.ErrorText>選択してください。</Field.ErrorText>
    </Field.Root>
    <Field.Root>
      <Field.Label>任せる</Field.Label>
      <Views name="own" defaultValue="card" />
    </Field.Root>
    <Field.Root disabled>
      <Field.Label>無効</Field.Label>
      <Views name="off" defaultValue="card" />
    </Field.Root>
    <Field.Root {...readOnly(true)}>
      <Field.Label>固定</Field.Label>
      <Views name="locked" defaultValue="card" />
    </Field.Root>
  </Form>
);

/** 入りきらない幅 */
export const Narrow = () => (
  <div style={{ width: "160px" }}>
    <Views label="狭い" defaultValue="list" />
  </div>
);
