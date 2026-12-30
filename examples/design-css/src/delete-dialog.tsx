import type { ReactElement, RefObject } from "react";
import { Button, Dialog } from "@design-css/react";
import type { Office } from "./office";

type Props = {
  office: Office;
  onDelete: () => void;
  /** 削除すると開いたボタンがなくなるので、代わりにフォーカスを移す要素 */
  returnFocusTo: RefObject<HTMLElement | null>;
  /** 開くボタン */
  children: ReactElement;
};

export function DeleteDialog({ office, onDelete, returnFocusTo, children }: Props) {
  return (
    <Dialog.Root role="alertdialog" returnFocusTo={returnFocusTo}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>拠点の削除</Dialog.Title>
        <Dialog.Description>
          「{office.name}」を削除します。この操作は取り消せません。
        </Dialog.Description>
        <Dialog.Footer>
          <Dialog.CloseTrigger asChild>
            <Button emphasis="outline">キャンセル</Button>
          </Dialog.CloseTrigger>
          <Dialog.CloseTrigger asChild>
            <Button tone="danger" onClick={onDelete}>
              削除
            </Button>
          </Dialog.CloseTrigger>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
