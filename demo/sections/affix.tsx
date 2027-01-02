import type { ReactNode } from "react";
import {
  Affix,
  Button,
  Card,
  Field,
  Icon,
  IconButton,
  NumberInput,
  PasswordInput,
  Select,
  TimeInput,
  type AffixProps,
  type InputSize,
} from "@design-css/react";
import { check, search } from "../icons";
import { Item } from "../item";
import { DemoDatePicker } from "./date-picker";

const Labeled = ({
  label,
  helper,
  error,
  children,
}: {
  label: string;
  helper?: string;
  error?: string;
  children: ReactNode;
}) => (
  <Field.Root invalid={!!error}>
    <Field.Label>{label}</Field.Label>
    {children}
    {helper && <Field.HelperText>{helper}</Field.HelperText>}
    {error && <Field.ErrorText>{error}</Field.ErrorText>}
  </Field.Root>
);

const sizes: InputSize[] = ["xs", "sm", "md", "lg"];
const Sized = (props: AffixProps) =>
  sizes.map((size) => (
    <Affix key={size} {...props} size={size}>
      <Field.Input size={size} aria-label={size} />
    </Affix>
  ));

export const AffixSection = () => (
  <section id="affix">
    <h2>Affix</h2>
    <Item title="前と後ろ">
      <div className="stretch">
        <Labeled label="サブドメイン" helper="半角英数字で入力してください。">
          <Affix before="https://" after=".example.com">
            <Field.Input defaultValue="sample" />
          </Affix>
        </Labeled>
        <Labeled label="締め日">
          <Affix before="毎月" after="日">
            <NumberInput min={1} max={31} defaultValue="25" />
          </Affix>
        </Labeled>
        <Labeled label="支払期限">
          <Affix after="以内">
            <Select items={["30 日", "60 日"]} defaultValue="30 日" />
          </Affix>
        </Labeled>
      </div>
    </Item>
    <Item title="size: xs / sm / md / lg">
      <div className="stretch">
        <Sized before={<Icon>{search}</Icon>} after="件" />
      </div>
    </Item>
    <Item title="ボタンとアイコン">
      <div className="stretch">
        <Labeled label="郵便番号">
          <Affix before="〒" after={<Button emphasis="outline">住所を検索</Button>}>
            <Field.Input />
          </Affix>
        </Labeled>
        <Labeled label="API キー">
          <Affix
            after={
              <IconButton label="確認" emphasis="outline">
                <Icon>{check}</Icon>
              </IconButton>
            }
          >
            <PasswordInput defaultValue="secret" />
          </Affix>
        </Labeled>
      </div>
    </Item>
    <Item title="日付・時刻・複数行">
      <div className="stretch">
        <Labeled label="開始日">
          <Affix after="から">
            <DemoDatePicker defaultValue={["2026-12-28"]} />
          </Affix>
        </Labeled>
        <Labeled label="開始時刻">
          <Affix after="から">
            <TimeInput defaultValue="09:30" />
          </Affix>
        </Labeled>
        <Labeled label="備考">
          <Affix before="注">
            <Field.Textarea />
          </Affix>
        </Labeled>
      </div>
    </Item>
    <Item title="状態">
      <div className="stretch">
        <Labeled label="エラー" error="31 以下の数字を入力してください。">
          <Affix before="毎月" after="日">
            <NumberInput defaultValue="40" />
          </Affix>
        </Labeled>
        <Field.Root disabled>
          <Field.Label>無効</Field.Label>
          <Affix
            before="〒"
            after={
              <Button emphasis="outline" disabled>
                住所を検索
              </Button>
            }
          >
            <Field.Input defaultValue="100-0001" />
          </Affix>
        </Field.Root>
      </div>
    </Item>
    <Item title="長い文字と Card の中">
      <Card.Root>
        <Card.Body>
          <Labeled label="公開ページ">
            <Affix before="https://www.example.com/companies/sample-trading/">
              <Field.Input />
            </Affix>
          </Labeled>
        </Card.Body>
      </Card.Root>
    </Item>
  </section>
);
