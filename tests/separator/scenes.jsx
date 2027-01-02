// Separator の見本。React 版と Hono 版の両方で使う
import { Separator } from "#ui/separator";
import { classes } from "../html/router-link";

export const Lines = () => (
  <div style={{ width: "300px" }}>
    <Separator {...classes("own")} id="line" />
    <Separator decorative={false} />
    <div style={{ display: "flex", alignItems: "center", gap: "8px", height: "40px" }}>
      左
      <Separator orientation="vertical" />
      中央
      <Separator orientation="vertical" decorative={false} />右
    </div>
  </div>
);
