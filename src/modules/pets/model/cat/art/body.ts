/** 身体、尾部和关节重叠区的贴图数据。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import sheets from "./sheets";
import type TSource from "./TSource";
import type TAdd from "./TAdd";

/**
 * 原生毛色与可替换的花纹分别烘焙，关节在同一张毛皮上取样。
 * @param stage 成长阶段。
 * @param source 原画取样函数。
 * @param props 配件取样函数。
 * @param add 注册纹理。
 * @returns {void} 无返回值。
 */
export default function body(stage: IAvatarProps["stage"], source: TSource, props: TSource, add: TAdd): void {
  const sheet = sheets[stage];

  for (const [
    id,
    scale
  ] of [
    [
      "body",
      .83
    ],
    [
      "ruff",
      .82
    ],
    [
      "tail",
      .63
    ]
  ] as const) {
    const box = sheet[id];

    add(id, source(box), scale);

    if (id !== "ruff") {
      add(`${id}Ink`, source(box, color => {
        color[3] *= Math.max(0, Math.min(1, (color[0] - color[1] - 35) / 97));
        color.fill(color[1], 0, 3);
      }), scale);
    }
  }

  for (const [
    id,
    rect,
    amount
  ] of [
    [
      "pad",
      [
        154,
        394,
        368,
        333
      ],
      .43
    ],
    [
      "back",
      [
        621,
        10,
        627,
        383
      ],
      .65
    ],
    [
      "belly",
      [
        6,
        12,
        613,
        380
      ],
      .65
    ],
    [
      "ball",
      [
        124,
        896,
        391,
        356
      ],
      .52
    ],
    [
      "food",
      [
        632,
        938,
        523,
        288
      ],
      .55
    ]
  ] as const) {
    if (id === "pad") {

      // 只保留肉垫颜色，毛爪轮廓由整腿提供。抓挠和腾空时不会多出第二只脚。
      add(id, props(rect, color => {
        const rosiness = color[0] - color[1];

        color[3] *= Math.min(1, Math.max(0, (rosiness - 32) / 29));
      }), amount);
    } else {
      add(id, props(rect), amount);
    }
  }

  // 背部另外保留低对比毛底和两类花纹遮罩，换色时不破坏高光。
  for (const pattern of [
    "soft",
    "spots",
    "patch"
  ]) {
    add(pattern, source(sheet.body, (color, x, y) => {
      const u = (x - sheet.body[0]) / sheet.body[2];

      const v = (y - sheet.body[1]) / sheet.body[3];

      const shade = Math.max(0, Math.min(1, (color[0] - color[1] - 12) / 63));

      if (pattern === "soft") {
        color[1] += (color[0] * .8 - color[1]) * shade * .82;
        color[2] += (color[0] * .64 - color[2]) * shade * .8;
      } else {
        const r = pattern === "spots" ? 4.8 : 1.9;

        const d = Math.hypot(Math.sin((u + v * .27) * Math.PI * r), Math.cos((v * .64 + u * .16) * Math.PI * r));

        color[3] *= Math.min(1, Math.max(0, (.8 - d + .08 * shade) * 7)) * Math.min(1, Math.max(0, (.73 - v) * 6));
        color[0] *= .92;
        color[1] *= .69;
        color[2] *= .57;
      }
    }), .53);
  }
}
