import * as hooks from "@design-css/hono/functions";
import { mount } from "#lib";
import { signal } from "hono/jsx/signal";
import { testHooks } from "./hooks";

testHooks({
  hooks,
  useValue: (initial) => {
    const value = signal(initial);
    return [value, (next) => void (value.value = next)];
  },
  read: (value) => value.value,
  mount,
});
