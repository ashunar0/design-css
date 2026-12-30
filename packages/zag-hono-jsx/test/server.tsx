/** @jsxImportSource hono/jsx */
// run.mjs がサーバーの HTML を作るときに読み込む
import { Select } from "../example/select";

export const renderSelect = () =>
  String(<Select label="都市" items={["東京", "大阪"]} value={["大阪"]} />);
