import mount from "@/modules/pets/avatars/model3d/renderer/mount";
import preset from "@/modules/pets/avatars/model3d/config/preset";
import valid from "@/modules/pets/avatars/model3d/config/valid";
import poseFrame from "@/modules/pets/utils/poseFrame";

// 固定前后、侧面和最容易出现穿模的姿态，便于不同版本直接对照。
const views = [
  [
    "idle",
    0
  ],
  [
    "idle",
    21
  ],
  [
    "idle",
    68
  ],
  [
    "idle",
    105
  ],
  [
    "idle",
    143
  ],
  [
    "idle",
    180
  ],
  [
    "run",
    0
  ],
  [
    "rest",
    0
  ],
  [
    "rest",
    62
  ],
  [
    "stretch",
    15
  ],
  [
    "feed",
    0
  ],
  [
    "feed",
    65
  ],
  [
    "pet",
    0
  ],
  [
    "play",
    12,
    0.27
  ],
  [
    "run",
    23
  ],
  [
    "run",
    47
  ],
  [
    "run",
    0,
    0,
    2
  ],
  [
    "stretch",
    62
  ]
];

/**
 * 在无头浏览器内复用实际画布和姿态计算，按操作选择输出画布。
 * @param data 已校验的导出请求。
 * @returns 透明立绘或深浅底动作对照图的 PNG 数据网址。
 */
export default function capture(data) {
  const defaults = preset(data.kind);

  const input = {
    ...data,
    scene: "garden",
    preview: true,
    parameters: {
      ...defaults,
      ...data.parameters
    }
  };

  if (!valid(input.parameters) || Object.keys(data.parameters).some(key => {
    return !Object.hasOwn(defaults, key);
  })) {
    throw new Error("外观参数不符合当前模块的规则");
  }

  const canvas = document.createElement("canvas");

  const session = mount(canvas, message => {
    throw new Error(message);
  });

  try {
    const {
      cell
    } = data;

    if (!cell) {
      session.paint(input, poseFrame(data.pose, data.time), data.size);

      return canvas.toDataURL("image/png");
    }

    const sheet = document.createElement("canvas");

    sheet.width = cell * 6;
    sheet.height = cell * 3;
    const context = sheet.getContext("2d");

    for (const [
      index,
      [
        pose,
        angle,
        time = 0.16,
        stage = data.stage
      ]
    ] of views.entries()) {
      input.parameters.angle = angle;
      input.pose = pose;
      input.stage = stage;
      session.paint(input, poseFrame(pose, time), cell * 2);
      const x = index % 6 * cell;

      const y = Math.floor(index / 6) * cell;

      context.fillStyle = index % 2 ? "#282539" : "#edf6ff";
      context.fillRect(x, y, cell, cell);
      context.drawImage(canvas, x, y, cell, cell);
    }

    return sheet.toDataURL("image/png");
  } finally {
    session.dispose();
  }
}
