// ルーターの Link の代わり。受け取った props を <a> に渡す
import { version } from "#jsx";

export const RouterLink = ({ to, children, ...props }) => (
  <a href={`#${to}`} {...props}>
    {children}
  </a>
);
/** class の書き方は、React と Hono で違う */
export const classes = (value) => ({ [version.includes("hono") ? "class" : "className"]: value });
