// 表示した直後（次のフレームの前）に消しても、エラーにならず、後片付けも済むこと。
// Hono の useEffect は次のフレームに予約され、消しても取り消されないので、packages/hono/src/lib/effects.ts で止めている
import { Actions } from "#ui/actions";
import { Alert } from "#ui/alert";
import { AppShell } from "#ui/app-shell";
import { Avatar } from "#ui/avatar";
import { Badge } from "#ui/badge";
import { Breadcrumbs } from "#ui/breadcrumbs";
import { Button } from "#ui/button";
import { Card } from "#ui/card";
import { Checkbox } from "#ui/checkbox";
import { Combobox } from "#ui/combobox";
import { DatePicker } from "#ui/date-picker";
import { DescriptionList } from "#ui/description-list";
import { Dialog } from "#ui/dialog";
import { Field } from "#ui/field";
import { FileUpload } from "#ui/file-upload";
import { Icon } from "#ui/icon";
import { IconButton } from "#ui/icon-button";
import { Input } from "#ui/input";
import { Link } from "#ui/link";
import { Menu } from "#ui/menu";
import { PinInput } from "#ui/pin-input";
import { Slider } from "#ui/slider";
import { TagsInput } from "#ui/tags-input";
import { TimeInput } from "#ui/time-input";
import { NumberInput } from "#ui/number-input";
import { Pagination } from "#ui/pagination";
import { PasswordInput } from "#ui/password-input";
import { Popover } from "#ui/popover";
import { Progress } from "#ui/progress";
import { RadioGroup } from "#ui/radio-group";
import { Select } from "#ui/select";
import { Sidebar } from "#ui/sidebar";
import { Spinner } from "#ui/spinner";
import { Steps } from "#ui/steps";
import { Switch } from "#ui/switch";
import { Table } from "#ui/table";
import { Tabs } from "#ui/tabs";
import { Tag } from "#ui/tag";
import { Textarea } from "#ui/textarea";
import { Timeline } from "#ui/timeline";
import { Toaster } from "#ui/toast";
import { Tooltip } from "#ui/tooltip";
import { VisuallyHidden } from "#ui/visually-hidden";
import { useLayoutEffect, useState } from "#jsx";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";

const image = new File(["<svg xmlns='http://www.w3.org/2000/svg'/>"], "a.svg", {
  type: "image/svg+xml",
});

/** すべてのコンポーネント。開閉するものは、開いた状態にする */
const scenes = {
  Actions: () => <Actions>操作</Actions>,
  Alert: () => <Alert title="お知らせ" />,
  AppShell: () => (
    <AppShell.Root>
      <AppShell.Main>本文</AppShell.Main>
    </AppShell.Root>
  ),
  Avatar: () => <Avatar name="山田" src="data:image/png,x" />,
  Badge: () => <Badge>状態</Badge>,
  Breadcrumbs: () => (
    <Breadcrumbs>
      <Breadcrumbs.Item>請求書</Breadcrumbs.Item>
    </Breadcrumbs>
  ),
  Button: () => <Button>保存</Button>,
  Card: () => <Card.Root>中身</Card.Root>,
  Checkbox: () => <Checkbox defaultChecked>同意する</Checkbox>,
  Combobox: () => <Combobox aria-label="都市" items={["東京", "大阪"]} defaultOpen />,
  DatePicker: () => (
    <DatePicker.Root>
      <DatePicker.Control>
        <DatePicker.Input aria-label="日付" />
        <DatePicker.Trigger />
      </DatePicker.Control>
      <DatePicker.Content />
    </DatePicker.Root>
  ),
  DescriptionList: () => (
    <DescriptionList>
      <DescriptionList.Item label="金額">100 円</DescriptionList.Item>
    </DescriptionList>
  ),
  Dialog: () => (
    <Dialog.Root open>
      <Dialog.Trigger>開く</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>確認</Dialog.Title>
      </Dialog.Content>
    </Dialog.Root>
  ),
  Field: () => (
    <Field.Root invalid>
      <Field.Label>名前</Field.Label>
      <Field.Input />
      <Field.ErrorText>入力してください</Field.ErrorText>
    </Field.Root>
  ),
  FileUpload: () => (
    <FileUpload aria-label="領収書" acceptedFiles={[image]} onFileChange={() => {}} />
  ),
  Icon: () => (
    <Icon>
      <svg />
    </Icon>
  ),
  IconButton: () => (
    <IconButton label="削除">
      <svg />
    </IconButton>
  ),
  Input: () => <Input aria-label="名前" />,
  Link: () => <Link href="#a">詳細</Link>,
  Menu: () => (
    <Menu.Root defaultOpen>
      <Menu.Trigger>操作</Menu.Trigger>
      <Menu.Content>
        <Menu.Root>
          <Menu.TriggerItem>共有</Menu.TriggerItem>
          <Menu.Content>
            <Menu.Item value="link">リンク</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      </Menu.Content>
    </Menu.Root>
  ),
  PinInput: () => <PinInput aria-label="認証コード" defaultValue="12" />,
  Slider: () => <Slider aria-label="音量" defaultValue={[20, 80]} />,
  TagsInput: () => <TagsInput aria-label="キーワード" defaultValue={["経費"]} />,
  TimeInput: () => <TimeInput aria-label="時刻" defaultValue="09:30" />,
  NumberInput: () => <NumberInput aria-label="金額" defaultValue="1" />,
  Pagination: () => <Pagination.Root aria-label="ページ" count={50} />,
  PasswordInput: () => <PasswordInput aria-label="パスワード" />,
  Popover: () => (
    <Popover.Root open>
      <Popover.Trigger>開く</Popover.Trigger>
      <Popover.Content aria-label="条件">中身</Popover.Content>
    </Popover.Root>
  ),
  Progress: () => <Progress label="取り込み" value={30} />,
  RadioGroup: () => <RadioGroup label="方法" items={[{ value: "card", label: "カード" }]} />,
  Select: () => <Select aria-label="都市" items={["東京", "大阪"]} defaultOpen />,
  Sidebar: () => <Sidebar.Content>中身</Sidebar.Content>,
  Spinner: () => <Spinner />,
  Steps: () => (
    <Steps steps={["選択", "確認"]}>
      <Steps.Content index={0}>選択</Steps.Content>
    </Steps>
  ),
  Switch: () => <Switch defaultChecked>通知</Switch>,
  Table: () => (
    <Table.Root aria-label="請求書" pinnedColumns={1}>
      <tbody>
        <tr>
          <td>1</td>
        </tr>
      </tbody>
    </Table.Root>
  ),
  Tabs: () => (
    <Tabs.Root defaultValue="a">
      <Tabs.List aria-label="表示">
        <Tabs.Trigger value="a">一覧</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="a">中身</Tabs.Content>
    </Tabs.Root>
  ),
  Tag: () => (
    <Tag.Group aria-label="条件">
      <Tag.Root>
        東京
        <Tag.Remove label="東京を外す" />
      </Tag.Root>
    </Tag.Group>
  ),
  Textarea: () => <Textarea aria-label="備考" />,
  Timeline: () => (
    <Timeline>
      <Timeline.Item>承認</Timeline.Item>
    </Timeline>
  ),
  Toaster: () => <Toaster />,
  Tooltip: () => (
    <Tooltip.Root>
      <Tooltip.Trigger>日付</Tooltip.Trigger>
      <Tooltip.Content>最終更新</Tooltip.Content>
    </Tooltip.Root>
  ),
  VisuallyHidden: () => <VisuallyHidden>説明</VisuallyHidden>,
};

/** 表示した直後に消し、次のフレームまで待つ */
async function showBriefly(scene) {
  const element = mount(function Briefly() {
    const [isShown, setIsShown] = useState(true);
    useLayoutEffect(() => setIsShown(false), []);
    return isShown ? <section>{scene()}</section> : <p>消した</p>;
  });
  await expect.poll(() => element.textContent).toBe("消した");
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

test("どのコンポーネントも、表示した直後に消してエラーにならない", async () => {
  const errors = [];
  let current;
  const record = (event) => errors.push(`${current}: ${event.message}`);
  window.addEventListener("error", record);
  onTestFinished(() => window.removeEventListener("error", record));
  for (const [name, scene] of Object.entries(scenes)) {
    current = name;
    await showBriefly(scene);
  }
  expect(errors).toEqual([]);
});

test("FileUpload を表示した直後に消すと、ページ全体へのドロップの制限も解除する", async () => {
  await showBriefly(scenes.FileUpload);
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(image);
  const event = new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer });
  document.body.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
});
