/** @jsxImportSource hono/jsx */
import type { Child } from "hono/jsx";

/** Icon が渡す属性（大きさや aria-hidden）を、svg にそのまま付ける */
const icon = (paths: () => Child) => (props: Record<string, unknown>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width={2}
    stroke-linecap="round"
    stroke-linejoin="round"
    {...props}
  >
    {paths()}
  </svg>
);

// どれも Lucide と同じ形
export const More = icon(() => (
  <>
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
    <circle cx="5" cy="12" r="1" />
  </>
));
export const Search = icon(() => (
  <>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </>
));
export const Download = icon(() => (
  <path d="M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5" />
));
