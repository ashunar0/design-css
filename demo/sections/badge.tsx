import { Badge, Icon, type BadgeEmphasis, type BadgeSize, type BadgeTone } from "@design-css/react";
import { check } from "../icons";
import { Item } from "../item";

const tones: [BadgeTone, string][] = [
  ["neutral", "下書き"],
  ["primary", "承認待ち"],
  ["success", "入金済み"],
  ["danger", "期限超過"],
  ["warning", "一部入金"],
  ["info", "送付済み"],
];

export function BadgeSection() {
  return (
    <section id="badge">
      <h2>Badge</h2>
      {(["subtle", "solid", "outline"] satisfies BadgeEmphasis[]).map((emphasis) => (
        <Item key={emphasis} title={emphasis}>
          <div className="row">
            {tones.map(([tone, label]) => (
              <Badge key={tone} tone={tone} emphasis={emphasis}>
                {label}
              </Badge>
            ))}
          </div>
        </Item>
      ))}
      <Item title="size">
        <div className="row">
          {(["sm", "md", "lg"] satisfies BadgeSize[]).map((size) => (
            <Badge key={size} size={size} tone="success">
              <Icon>{check}</Icon>
              入金済み {size}
            </Badge>
          ))}
        </div>
      </Item>
    </section>
  );
}
