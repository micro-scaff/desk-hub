/** 将三龄动作与翻滚视角绑定到统一逻辑画布。每个视角都带有独立的染色和落地标注。 */
import sharp from "sharp";

import actionMaterial from "./actionMaterial.mjs";
import actionSheet from "./actionSheet.mjs";
import rollGeometry from "./rollGeometry.mjs";

const minEdge = 145;

const maxEdge = 195;

const actions = [
  "Walk",
  "Run",
  "Roll",
  "Sleep"
];

/**
 * 以该年龄的待机面积校准姿态体量，保留跑跳和翻身时的侧向及旋转余量。
 * @param action 姿态名称。
 * @param piece 原画局部纹理。
 * @param target 待机姿势的逻辑面积。
 * @returns 居中于 x=128、底边 y=231 的矩形，单位为 256 画布上的逻辑像素。
 */
function layout(action, piece, target) {
  const {
    width, height, area
  } = piece;

  const edge = Math.max(width, height);

  const scale = Math.sqrt(target / (action === "Roll" ? piece.solid : area));

  const unit = action === "Roll"
    ? Math.min(maxEdge / edge, Math.max(minEdge / edge, scale))
    : Math.min((action === "Run" ? 222 : 212) / width, 198 / height, scale);

  return [
    128 - width * unit / 2,
    231 - height * unit,
    width * unit,
    height * unit
  ];
}

/**
 * 在各视角可容纳的实色面积交集中，取最接近原画中位体量的值，避免收身和展开时画面忽大忽小。
 * @param poses 该年龄所有翻滚视角。
 * @param rest 原仰卧画，用于保持与其他动作相近的尺寸。
 * @returns 以逻辑像素计量的目标面积。
 */
function mass(poses, rest) {
  const fill = poses.map(part => {
    return part.solid / Math.max(part.width, part.height) ** 2;
  });

  const min = minEdge ** 2 * Math.max(...fill);

  const max = maxEdge ** 2 * Math.min(...fill);

  if (min > max) {
    return Math.sqrt(min * max);
  }

  const samples = [
    ...poses,
    rest
  ].map(part => {
    return part.area * (174 / Math.max(part.width, part.height)) ** 2;
  });

  samples.sort((a, b) => {
    return a - b;
  });

  return Math.min(max, Math.max(min, samples[Math.floor(samples.length / 2)]));
}

/**
 * 为装箱保留独立的原始纹理，为运行时保留相对坐标、下沿、颜色与动作信息。
 * @param part 分离后的单张画。
 * @param action 动作名称。
 * @param target 逻辑像素面积基准。
 * @param material 当前视角局部染色标注。
 * @returns 可参与统一装箱的姿势。
 */
function surface(part, action, target, material) {
  const {
    pixels, width, height, tone, floor
  } = part;

  return {
    box: layout(action, part, target),
    floor,
    width,
    height,
    image: sharp(pixels, {
      raw: {
        width,
        height,
        channels: 4
      }
    }),
    tone,
    material,
    ...(action === "Roll") && rollGeometry(part)
  };
}

/**
 * 读取指定年龄的四动作与附属翻滚视图。顺序和物种动作标注一致，主图与降级图共用同一套坐标。
 * @param dir 当前物种的制图目录。
 * @param stage 年龄行，依次为幼年、成长及成年。
 * @param target 待机姿势的逻辑面积。
 * @returns 四个可交给正式制图装箱器的动作部件。
 */
export default async function actionTiles(dir, stage, target) {
  const [
    plate,
    rotations
  ] = await Promise.all([
    actionSheet(dir),
    actionSheet(dir, true)
  ]);

  const poses = plate[stage];

  const views = rotations[stage];

  const area = mass(views, poses[actions.indexOf("Roll")]);

  return actions.map((action, i) => {
    const piece = {
      id: `Base_Action${action}`,
      bone: "body",
      action,
      ...surface(poses[i], action, action === "Roll" ? area : target, actionMaterial(dir, stage, action))
    };

    if (action === "Roll") {
      piece.views = views.map((part, index) => {
        return surface(part, action, area, actionMaterial(dir, stage, `Roll${index + 1}`));
      });
    }

    return piece;
  });
}
