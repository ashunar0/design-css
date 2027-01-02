// Fieldset の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Button } from "#ui/button";
import { Field } from "#ui/field";
import { Fieldset } from "#ui/fieldset";
import { NumberInput } from "#ui/number-input";
import { controls } from "../field/scenes";
import { Form } from "../field/form";

export const Described = () => (
  <div>
    <Fieldset.Root required>
      <Fieldset.Legend>
        請求先
        <Fieldset.RequiredIndicator />
      </Fieldset.Legend>
      <Fieldset.HelperText>補足</Fieldset.HelperText>
    </Fieldset.Root>
    <Fieldset.Root invalid>
      <Fieldset.Legend optional>連絡先</Fieldset.Legend>
      <Fieldset.ErrorText>エラー</Fieldset.ErrorText>
    </Fieldset.Root>
    <Fieldset.Root>
      <Fieldset.Legend>備考</Fieldset.Legend>
      <Fieldset.ErrorText>エラー</Fieldset.ErrorText>
    </Fieldset.Root>
  </div>
);

/** すべての入力欄を、Field の中と外に置く。入れ子の内側の disabled は、外側を打ち消さない */
export function Everything() {
  const [disabled, setDisabled] = useState(false);
  return (
    <div>
      <button type="button" data-toggle="" onClick={() => setDisabled(!disabled)}>
        切り替え
      </button>
      <Fieldset.Root disabled={disabled}>
        <Fieldset.Legend>外側</Fieldset.Legend>
        {Object.entries(controls).map(([name, Control]) => (
          <div key={name}>
            <Field.Root>
              <Field.Label>{name}</Field.Label>
              <Control />
            </Field.Root>
            {!/^(Input|Textarea)$/.test(name) && <Control />}
          </div>
        ))}
        <Fieldset.Root disabled={false}>
          <Fieldset.Legend>内側</Fieldset.Legend>
          <NumberInput aria-label="金額" disabled={false} />
          <Button>確認</Button>
        </Fieldset.Root>
      </Fieldset.Root>
    </div>
  );
}

export const InForm = () => (
  <Form>
    <NumberInput aria-label="数量" name="count" defaultValue="1" />
    <Fieldset.Root disabled>
      <Fieldset.Legend>振込先</Fieldset.Legend>
      <NumberInput aria-label="金額" name="amount" defaultValue="1000" />
    </Fieldset.Root>
  </Form>
);
