// Skeleton の見本。React 版と Hono 版の両方で使う
import { Skeleton } from "#ui/skeleton";
import { classes } from "../html/router-link";

export const Shapes = () => (
  <div>
    <Skeleton {...classes("own")} style={{ width: "40px", height: "40px", borderRadius: "50%" }} />
    <Skeleton text id="line" style={{ width: "120px" }} />
  </div>
);

/** 読み込みの前後で、高さを比べる */
export const Loading = ({ name }) => (
  <div style={{ width: "300px" }}>
    <h2 style={{ fontSize: "24px", lineHeight: 1.4, margin: 0 }}>{name ?? <Skeleton text />}</h2>
    <p style={{ fontSize: "13px", lineHeight: 1.7, margin: 0 }}>{name ?? <Skeleton text />}</p>
  </div>
);
