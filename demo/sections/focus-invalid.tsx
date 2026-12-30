import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Button,
  Checkbox,
  Field,
  NumberInput,
  RadioGroup,
  Select,
  Switch,
  createListCollection,
} from "@design-css/react";
import { focusFirstInvalid } from "@design-css/react/functions";
import { Item } from "../item";
import { DemoCombobox } from "./combobox";
import { DemoDatePicker } from "./date-picker";

const names = [
  "title",
  "detail",
  "account",
  "department",
  "date",
  "amount",
  "method",
  "agree",
  "notify",
] as const;
type Name = (typeof names)[number];
const accounts = createListCollection({
  items: [
    { value: "travel", label: "旅費交通費" },
    { value: "supplies", label: "消耗品費" },
  ],
});

const validate = (data: FormData): Name[] => names.filter((name) => !data.get(name));
const wait = () => new Promise((resolve) => setTimeout(resolve, 100));

function Fields({ errors }: { errors: Name[] }) {
  const field = (name: Name) => ({ required: true, invalid: errors.includes(name) });
  const error = (text: string) => <Field.ErrorText>{text}</Field.ErrorText>;
  return (
    <>
      <Field.Root {...field("title")}>
        <Field.Label>件名</Field.Label>
        <Field.Input name="title" />
        {error("件名を入力してください。")}
      </Field.Root>
      <Field.Root {...field("detail")}>
        <Field.Label>内容</Field.Label>
        <Field.Textarea name="detail" />
        {error("内容を入力してください。")}
      </Field.Root>
      <Field.Root {...field("account")}>
        <Field.Label>勘定科目</Field.Label>
        <Select.Root collection={accounts} name="account">
          <Select.Control>
            <Select.Trigger>
              <Select.ValueText placeholder="選択してください" />
              <Select.Indicator />
            </Select.Trigger>
          </Select.Control>
          <Select.Content>
            {accounts.items.map((item) => (
              <Select.Item key={item.value} item={item}>
                <Select.ItemText>{item.label}</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
          <Select.HiddenSelect />
        </Select.Root>
        {error("勘定科目を選択してください。")}
      </Field.Root>
      <Field.Root {...field("department")}>
        <Field.Label>負担部署</Field.Label>
        <DemoCombobox name="department" />
        {error("負担部署を選択してください。")}
      </Field.Root>
      <Field.Root {...field("date")}>
        <Field.Label>利用日</Field.Label>
        <DemoDatePicker name="date" />
        {error("利用日を入力してください。")}
      </Field.Root>
      <Field.Root {...field("amount")}>
        <Field.Label>利用金額</Field.Label>
        <NumberInput name="amount" unit="円" />
        {error("利用金額を入力してください。")}
      </Field.Root>
      <Field.Root {...field("method")}>
        <Field.Label>精算方法</Field.Label>
        <RadioGroup.Root name="method">
          {["給与と一緒に振込", "現金"].map((label) => (
            <RadioGroup.Item key={label} value={label}>
              <RadioGroup.ItemControl />
              <RadioGroup.ItemText>{label}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        {error("精算方法を選択してください。")}
      </Field.Root>
      <Checkbox.Root>
        <Checkbox.Control name="agree" invalid={errors.includes("agree")} />
        <Checkbox.Label>経費規程に同意</Checkbox.Label>
      </Checkbox.Root>
      <Switch.Root>
        <Switch.Control name="notify" invalid={errors.includes("notify")} />
        <Switch.Label>上長に通知</Switch.Label>
      </Switch.Root>
      <div className="row">
        <Button type="submit">申請</Button>
      </div>
    </>
  );
}

/** エラーを state で持つ場合。検証の結果を state に入れた直後に呼ぶ */
function StateForm({ server }: { server: boolean }) {
  const [errors, setErrors] = useState<Name[]>([]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const next = validate(new FormData(form));
    if (server) await wait();
    setErrors(next);
    focusFirstInvalid(form);
  };
  return (
    <form className="stretch" noValidate onSubmit={submit}>
      <Fields errors={errors} />
    </form>
  );
}

/** useActionState の場合。エラーがいつ画面に反映されるかを呼び出す側では決められないので、反映されたあとの useEffect で呼ぶ */
function ActionForm() {
  const form = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(
    async (_: { errors: Name[] }, data: FormData) => {
      await wait();
      return { errors: validate(data) };
    },
    { errors: [] },
  );
  useEffect(() => focusFirstInvalid(form.current), [state]);
  return (
    <form
      ref={form}
      className="stretch"
      noValidate
      // action だけを渡すと、React が送信後にフォームをリセットする
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <Fields errors={state.errors} />
    </form>
  );
}

const modes = ["画面", "サーバー", "useActionState"] as const;

export function FocusInvalidSection() {
  const [mode, setMode] = useState<(typeof modes)[number]>("画面");
  return (
    <section id="focus-invalid">
      <h2>focusFirstInvalid</h2>
      <Item title="検証の方法">
        <RadioGroup.Root
          aria-label="検証の方法"
          orientation="horizontal"
          value={mode}
          onChange={(event) => setMode(event.target.value as typeof mode)}
        >
          {modes.map((value) => (
            <RadioGroup.Item key={value} value={value}>
              <RadioGroup.ItemControl />
              <RadioGroup.ItemText>{value}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </Item>
      <Item title="エラーのある最初の欄">
        {mode === "useActionState" ? (
          <ActionForm />
        ) : (
          <StateForm key={mode} server={mode === "サーバー"} />
        )}
      </Item>
    </section>
  );
}
