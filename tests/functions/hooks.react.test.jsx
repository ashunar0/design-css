import * as hooks from "@design-css/react/functions";
import { mount } from "#lib";
import { StrictMode, useState } from "react";
import { testHooks } from "./hooks";

testHooks({
  hooks,
  useValue: useState,
  read: (value) => value,
  // StrictMode は、最初に 1 度だけ後始末をしてから動かし直す。後始末のあとも使えることを確認する
  mount: (Scene) =>
    mount(() => (
      <StrictMode>
        <Scene />
      </StrictMode>
    )),
});
