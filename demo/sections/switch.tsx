import { Checkbox, Field, Switch } from "@design-css/react";
import { Item } from "../item";

export function DemoSwitch({
  label,
  description,
  ...props
}: { label: string; description?: string } & Parameters<typeof Switch.Control>[0]) {
  return (
    <Switch.Root>
      <Switch.Control {...props} />
      <Switch.Label>{label}</Switch.Label>
      {description && <Switch.Description>{description}</Switch.Description>}
    </Switch.Root>
  );
}

export function SwitchSection() {
  return (
    <section id="switch">
      <h2>Switch</h2>
      <Item title="標準">
        <div className="checks">
          <DemoSwitch label="オフ" />
          <DemoSwitch label="オン" defaultChecked />
        </div>
      </Item>
      <Item title="disabled">
        <div className="checks">
          <DemoSwitch label="オフ" disabled />
          <DemoSwitch label="オン" disabled defaultChecked />
        </div>
      </Item>
      <Item title="invalid">
        <div className="checks">
          <DemoSwitch label="オフ" invalid />
          <DemoSwitch label="オン" invalid defaultChecked />
        </div>
      </Item>
      <Item title="readOnly">
        <div className="checks">
          <DemoSwitch label="オフ" readOnly />
          <DemoSwitch label="オン" readOnly defaultChecked />
        </div>
      </Item>
      <Item title="Description">
        <div className="stack">
          <DemoSwitch
            label="メール通知"
            description="申請が届いたときに通知します。"
            defaultChecked
          />
          <DemoSwitch
            label="月次レポートを自動で送信し、送信の結果を管理者全員に通知する。送信先は設定画面で変更できます。"
            description="毎月 1 日の午前 9 時に送信します。1 日が休日の場合も、日付は変わりません。レポートには前月分の集計が含まれます。"
          />
          <DemoSwitch label="外部連携" description="管理者のみ変更できます。" disabled />
        </div>
      </Item>
      <Item title="ラベルなし">
        <div className="checks">
          <Switch.Root>
            <Switch.Control aria-label="1 行目を有効にする" />
          </Switch.Root>
          <Switch.Root>
            <Switch.Control aria-label="2 行目を有効にする" defaultChecked />
          </Switch.Root>
        </div>
      </Item>
      <Item title="Checkbox との並び">
        <div className="stack">
          <DemoSwitch label="自動更新" defaultChecked />
          <Checkbox.Root>
            <Checkbox.Control defaultChecked />
            <Checkbox.Label>更新前に通知する</Checkbox.Label>
          </Checkbox.Root>
        </div>
      </Item>
      <Item title="Field">
        <div className="fields">
          <Field.Root>
            <Field.Label>公開設定</Field.Label>
            <DemoSwitch label="社外に公開する" />
            <Field.HelperText>公開すると、取引先が閲覧できます。</Field.HelperText>
          </Field.Root>
          <Field.Root invalid>
            <DemoSwitch label="二段階認証" description="ログイン時に認証コードを入力します。" />
            <Field.ErrorText>管理者は二段階認証を有効にしてください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
    </section>
  );
}
