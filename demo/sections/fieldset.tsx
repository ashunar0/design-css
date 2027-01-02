import { useState, type ReactNode } from "react";
import {
  Button,
  Card,
  Checkbox,
  Combobox,
  Dialog,
  Field,
  Fieldset,
  FileUpload,
  Input,
  NumberInput,
  PasswordInput,
  RadioGroup,
  SegmentGroup,
  Select,
  Switch,
  TimeInput,
} from "@design-css/react";
import { Item } from "../item";
import { DemoDatePicker } from "./date-picker";

const Labeled = ({ label, children }: { label: string; children: ReactNode }) => (
  <Field.Root>
    <Field.Label>{label}</Field.Label>
    {children}
  </Field.Root>
);

const Address = () => (
  <>
    <Labeled label="郵便番号">
      <Field.Input />
    </Labeled>
    <Labeled label="住所">
      <Field.Input />
    </Labeled>
  </>
);

/** 無効をまとめて切り替える */
function DisabledSample() {
  const [disabled, setDisabled] = useState(true);
  return (
    <div className="stretch">
      <Checkbox checked={disabled} onChange={(event) => setDisabled(event.target.checked)}>
        まとめて無効にする
      </Checkbox>
      <Fieldset.Root disabled={disabled}>
        <Fieldset.Legend>振込先</Fieldset.Legend>
        <Labeled label="金融機関">
          <Combobox items={["みずほ銀行"]} defaultValue="みずほ銀行" />
        </Labeled>
        <Labeled label="口座種別">
          <Select items={["普通", "当座"]} defaultValue="普通" />
        </Labeled>
        <Labeled label="口座番号">
          <PasswordInput defaultValue="1234567" />
        </Labeled>
        <Labeled label="金額">
          <NumberInput unit="円" defaultValue="1000" />
        </Labeled>
        <Labeled label="振込日">
          <DemoDatePicker defaultValue={["2026-12-28"]} />
        </Labeled>
        <Labeled label="時刻">
          <TimeInput defaultValue="09:30" />
        </Labeled>
        <Labeled label="通帳の写し">
          <FileUpload />
        </Labeled>
        <RadioGroup
          label="手数料"
          items={["当社負担", "先方負担"].map((label) => ({ label, value: label }))}
          defaultValue="当社負担"
        />
        <SegmentGroup
          label="区分"
          items={["個人", "法人"].map((label) => ({ label, value: label }))}
          defaultValue="法人"
        />
        <Checkbox defaultChecked>次回も使用する</Checkbox>
        <Switch>通知する</Switch>
        <Input aria-label="備考" defaultValue="Field の外の入力欄" />
        <div>
          <Button emphasis="outline">口座を確認</Button>
        </div>
      </Fieldset.Root>
    </div>
  );
}

export const FieldsetSection = () => (
  <section id="fieldset">
    <h2>Fieldset</h2>
    <Item title="標準">
      <Fieldset.Root>
        <Fieldset.Legend>請求先</Fieldset.Legend>
        <Address />
      </Fieldset.Root>
    </Item>
    <Item title="必須・補足文">
      <Fieldset.Root required>
        <Fieldset.Legend>
          請求先
          <Fieldset.RequiredIndicator />
        </Fieldset.Legend>
        <Fieldset.HelperText>請求書の宛名に印字されます。</Fieldset.HelperText>
        <Address />
      </Fieldset.Root>
    </Item>
    <Item title="任意・エラー">
      <Fieldset.Root invalid>
        <Fieldset.Legend optional>連絡先</Fieldset.Legend>
        <Labeled label="メールアドレス">
          <Field.Input />
        </Labeled>
        <Labeled label="電話番号">
          <Field.Input />
        </Labeled>
        <Fieldset.ErrorText>
          メールアドレスか電話番号のどちらかを入力してください。
        </Fieldset.ErrorText>
      </Fieldset.Root>
    </Item>
    <Item title="まとめて無効">
      <DisabledSample />
    </Item>
    <Item title="入れ子と長い文字">
      <Fieldset.Root>
        <Fieldset.Legend>
          請求先と送付先が異なる場合に入力する、経理部の担当者と送付先の住所
        </Fieldset.Legend>
        <Labeled label="担当者">
          <Field.Input />
        </Labeled>
        <Fieldset.Root>
          <Fieldset.Legend>送付先</Fieldset.Legend>
          <Address />
        </Fieldset.Root>
      </Fieldset.Root>
    </Item>
    <Item title="Card と Dialog の中">
      <div className="stretch">
        <Card.Root>
          <Card.Body>
            <Fieldset.Root>
              <Fieldset.Legend>請求先</Fieldset.Legend>
              <Address />
            </Fieldset.Root>
          </Card.Body>
        </Card.Root>
        <div>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">請求先を変更</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>請求先の変更</Dialog.Title>
              <Dialog.Body>
                <Fieldset.Root required>
                  <Fieldset.Legend>
                    請求先
                    <Fieldset.RequiredIndicator />
                  </Fieldset.Legend>
                  <Address />
                </Fieldset.Root>
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </div>
    </Item>
  </section>
);
