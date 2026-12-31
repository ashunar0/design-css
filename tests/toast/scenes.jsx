// Toast の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Button } from "#ui/button";
import { Dialog } from "#ui/dialog";
import { Toaster, toaster } from "#ui/toast";

const Modal = ({ name, children }) => (
  <Dialog.Root>
    <Dialog.Trigger asChild>
      <Button>{`${name}を開く`}</Button>
    </Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>{name}</Dialog.Title>
      {children}
    </Dialog.Content>
  </Dialog.Root>
);

/** Dialog の外に Toaster を置いた画面。Dialog は 2 つまで重ねて開ける */
export const App = () => (
  <main>
    <Modal name="外側">
      <Button onClick={() => toaster.create({ title: "中からの通知", duration: Infinity })}>
        通知する
      </Button>
      <Modal name="内側">
        <Button>内側のボタン</Button>
      </Modal>
    </Modal>
    <Toaster />
  </main>
);

/** 開いたまま、コンポーネントごと外せる Dialog */
export function Removable() {
  const [isShown, setIsShown] = useState(true);
  return (
    <main>
      {isShown && (
        <Dialog.Root defaultOpen>
          <Dialog.Content>
            <Dialog.Title>外側</Dialog.Title>
            <Button onClick={() => setIsShown(false)}>外す</Button>
          </Dialog.Content>
        </Dialog.Root>
      )}
      <Button>外のボタン</Button>
      <Toaster />
    </main>
  );
}

/** Toaster をあとから置き、外せる画面 */
export function Late() {
  const [isShown, setIsShown] = useState(false);
  return (
    <main>
      <Button onClick={() => setIsShown(!isShown)}>切り替え</Button>
      {isShown && <Toaster />}
    </main>
  );
}
