// Heading の見本。React 版と Hono 版で共有する
import { Heading } from "#ui/heading";
import { classes, RouterLink } from "../html/router-link";

/** 大きさごとの標準のレベル */
export const Sizes = () => (
  <div>
    <Heading size="lg">経費申請</Heading>
    <Heading>承認待ちの申請</Heading>
    <Heading size="md">承認済みの申請</Heading>
    <Heading size="sm">営業部</Heading>
  </div>
);

/** 大きさを変えずに、レベルだけを変える */
export const Levels = () => (
  <div>
    {["h1", "h2", "h3", "h4", "h5", "h6"].map((Level) => (
      <Heading key={Level} asChild>
        <Level>{Level}</Level>
      </Heading>
    ))}
  </div>
);

export const Attributes = () => (
  <div>
    <Heading size="lg" id="title" tabIndex={-1} {...classes("own")}>
      <RouterLink to="expenses">経費申請</RouterLink>
    </Heading>
    <Heading size="sm" asChild {...classes("slot")}>
      <h2 {...classes("child")}>営業部</h2>
    </Heading>
  </div>
);
