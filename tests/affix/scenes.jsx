// Affix の見本。React 版と Hono 版の両方で使う
import { Affix } from "#ui/affix";
import { Field } from "#ui/field";
import { NumberInput } from "#ui/number-input";
import { Select } from "#ui/select";
import { Form } from "../field/form";

export const All = () => (
  <div>
    <Field.Root invalid>
      <Field.Label>締め日</Field.Label>
      <Affix before="毎月" after="日">
        <NumberInput defaultValue="40" />
      </Affix>
      <Field.HelperText>補足</Field.HelperText>
      <Field.ErrorText>エラー</Field.ErrorText>
    </Field.Root>
    <Affix after="件" size="sm">
      <Field.Input aria-label="件数" size="sm" />
    </Affix>
    <Field.Root disabled>
      <Field.Label>郵便番号</Field.Label>
      <Affix before={<Select aria-label="国" items={["日本"]} />}>
        <Field.Input />
      </Affix>
    </Field.Root>
  </div>
);

export const InForm = () => (
  <Form>
    <Field.Root required>
      <Field.Label>支払期限</Field.Label>
      <Affix
        before={
          <Select aria-label="起算日" name="from" items={["月末", "請求日"]} defaultValue="月末" />
        }
        after="日以内"
      >
        <NumberInput name="days" />
      </Affix>
    </Field.Root>
  </Form>
);
