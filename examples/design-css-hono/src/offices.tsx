import { useRef } from "hono/jsx";
import { signal } from "hono/jsx/signal";
import { Badge, Button, Card } from "@design-css/hono";
import { DeleteDialog } from "./delete-dialog";
import { EditDialog } from "./edit-dialog";
import type { Office } from "./office";

const offices = signal<Office[]>([
  {
    id: "1",
    name: "東京本社",
    address: "東京都千代田区丸の内1-1-1",
    phone: "03-0000-0000",
    head: true,
  },
  { id: "2", name: "大阪支店", address: "大阪府大阪市北区梅田2-2-2", phone: "06-0000-0000" },
  { id: "3", name: "福岡営業所", address: "福岡県福岡市博多区博多駅前3-3-3", phone: "" },
]);

export function Offices() {
  const addButton = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-2xl font-semibold">拠点設定</h1>
        <EditDialog
          title="拠点の追加"
          onSave={(values) =>
            (offices.value = [...offices.value, { ...values, id: crypto.randomUUID() }])
          }
        >
          <Button ref={addButton}>拠点を追加</Button>
        </EditDialog>
      </div>
      <Card.Root elevated>
        <Card.Header>
          <Card.Title asChild>
            <h2>拠点一覧</h2>
          </Card.Title>
          <Card.Description>本社は削除できません。</Card.Description>
        </Card.Header>
        <Card.Body>
          <ul class="divide-y divide-border">
            {offices.value.map((office) => (
              <li
                key={office.id}
                class="flex flex-col justify-between gap-x-6 gap-y-3 py-4 last:pb-0 sm:flex-row sm:items-center"
              >
                <div class="min-w-0">
                  <p class="flex flex-wrap items-center gap-2 font-medium">
                    {office.name}
                    {office.head && <Badge size="sm">本社</Badge>}
                  </p>
                  <p class="text-sm text-fg-muted">{office.address}</p>
                  <p class="text-sm text-fg-muted">{office.phone || "電話番号未登録"}</p>
                </div>
                <div class="flex gap-2">
                  <EditDialog
                    title="拠点の編集"
                    office={office}
                    onSave={(values) =>
                      (offices.value = offices.value.map((item) =>
                        item.id === office.id ? { ...item, ...values } : item,
                      ))
                    }
                  >
                    <Button size="sm" emphasis="outline" aria-label={`${office.name}を編集`}>
                      編集
                    </Button>
                  </EditDialog>
                  <DeleteDialog
                    office={office}
                    returnFocusTo={addButton}
                    onDelete={() =>
                      (offices.value = offices.value.filter((item) => item.id !== office.id))
                    }
                  >
                    <Button
                      size="sm"
                      emphasis="ghost"
                      tone="danger"
                      disabled={office.head}
                      aria-label={`${office.name}を削除`}
                    >
                      削除
                    </Button>
                  </DeleteDialog>
                </div>
              </li>
            ))}
          </ul>
        </Card.Body>
      </Card.Root>
    </>
  );
}
