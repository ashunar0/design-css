import type { ComponentProps } from "react";
import { Breadcrumbs, Icon, IconButton, Menu } from "@design-css/react";
import { Item } from "../item";

/** ルーターの Link の代わり */
const RouterLink = ({ to, children, ...props }: ComponentProps<"a"> & { to: string }) => (
  <a href={to} {...props}>
    {children}
  </a>
);

export function BreadcrumbsSection() {
  return (
    <section id="breadcrumbs">
      <h2>Breadcrumbs</h2>
      <Item title="標準">
        <Breadcrumbs>
          <Breadcrumbs.Item href="#breadcrumbs">ホーム</Breadcrumbs.Item>
          <Breadcrumbs.Item href="#breadcrumbs">経費申請</Breadcrumbs.Item>
          <Breadcrumbs.Item current>EX-1042</Breadcrumbs.Item>
        </Breadcrumbs>
      </Item>
      <Item title="狭い幅">
        <Breadcrumbs className="narrow" aria-label="承認ルートの位置">
          <Breadcrumbs.Item href="#breadcrumbs">ホーム</Breadcrumbs.Item>
          <Breadcrumbs.Item href="#breadcrumbs">組織の設定</Breadcrumbs.Item>
          <Breadcrumbs.Item href="#breadcrumbs">部署とメンバー</Breadcrumbs.Item>
          <Breadcrumbs.Item current>
            マーケティング部とカスタマーサポート部の承認ルート
          </Breadcrumbs.Item>
        </Breadcrumbs>
      </Item>
      <Item title="asChild（ルーターの Link）">
        <Breadcrumbs aria-label="取引先の位置">
          <Breadcrumbs.Item>
            <Breadcrumbs.Link asChild>
              <RouterLink to="#breadcrumbs">取引先</RouterLink>
            </Breadcrumbs.Link>
          </Breadcrumbs.Item>
          <Breadcrumbs.Item current>サンプル商事</Breadcrumbs.Item>
        </Breadcrumbs>
      </Item>
      <Item title="途中の階層の省略">
        <Breadcrumbs aria-label="フォルダの位置">
          <Breadcrumbs.Item href="#breadcrumbs">書類</Breadcrumbs.Item>
          <Breadcrumbs.Item>
            <Menu.Root>
              <Menu.Trigger asChild>
                <IconButton size="xs" label="途中の階層を表示">
                  <Icon>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      strokeLinecap="round"
                    >
                      <path d="M5 12h.01M12 12h.01M19 12h.01" />
                    </svg>
                  </Icon>
                </IconButton>
              </Menu.Trigger>
              <Menu.Content>
                <Menu.Item value="2026">2026 年度</Menu.Item>
                <Menu.Item value="sales">営業部</Menu.Item>
              </Menu.Content>
            </Menu.Root>
          </Breadcrumbs.Item>
          <Breadcrumbs.Item current>請求書</Breadcrumbs.Item>
        </Breadcrumbs>
      </Item>
    </section>
  );
}
