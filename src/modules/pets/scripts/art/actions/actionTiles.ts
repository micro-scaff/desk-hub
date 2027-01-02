/** 将三龄动作与翻滚视角绑定到统一逻辑画布。每个视角都带有独立的染色和落地标注。 */
import sharp from "sharp";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type IMaterial from "../../../model/appearance/IMaterial";
import type IActionSurface from "../../../model/rig/types/IActionSurface";
import type ISheetPiece from "../types/ISheetPiece";
import type ITile from "../types/ITile";
import type IView from "../types/IView";
import type TBox from "../types/TBox";
import actionMaterial from "./actionMaterial";
import actionSheet from "./actionSheet";
import rollGeometry from "./rollGeometry";

/** 动作图层以及待机骨架需要使用的共同缩放比例。 */
interface IActionTiles {
  pieces: ITile[];
  scale: number;
}

const actions: IActionSurface["action"][] = [
  "Walk",
  "Run",
  "Roll",
  "Sleep"
];

/**
 * 根据活动范围保留摆尾、起伏和旋转边距，长条姿态也只能等比缩放。
 * @param action 姿态名称。
 * @param part 带透明边的局部原画。
 * @returns 该姿态在逻辑画布中能容纳的最大实色面积。
 */
function capacity(action: IActionSurface["action"], part: ISheetPiece): number {

  // 慢走时前后掌交错伸到躯干外，连同蓬松毛边一起预留每侧 17 像素。
  const width = action === "Walk" ? 222 : 234;

  const unit = action === "Roll"
    ? 224 / Math.max(part.width, part.height)
    : Math.min(width / part.width, (action === "Sleep" ? 212 : 205) / part.height);

  return part.solid * unit ** 2;
}

/**
 * 以同龄待机和动作共同的实色面积为基准，保持各姿势的落地线。
 * @param action 姿态名称。
 * @param piece 原画局部纹理。
 * @param target 待机姿势的逻辑面积。
 * @returns 居中于 x=128、底边 y=231 的矩形，单位为 256 画布上的逻辑像素。
 */
function layout(action: IActionSurface["action"], piece: ISheetPiece, target: number): TBox {
  const {
    width, height, solid
  } = piece;

  const unit = Math.sqrt(Math.min(target, capacity(action, piece)) / solid);

  return [
    128 - width * unit / 2,
    231 - height * unit,
    width * unit,
    height * unit
  ];
}

/**
 * 为装箱保留独立的原始纹理，为运行时保留相对坐标、下沿、颜色与动作信息。
 * @param part 分离后的单张画。
 * @param action 动作名称。
 * @param target 逻辑像素面积基准。
 * @param material 当前视角局部染色标注。
 * @returns 可参与统一装箱的姿势。
 */
function surface(part: ISheetPiece, action: IActionSurface["action"], target: number, material: IMaterial): Omit<IView, "center" | "hull"> {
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
    material
  };
}

/**
 * 为翻滚主图和各个视角补齐任意旋转角度下的支撑轮廓。
 * @param part 分离后的翻滚原画。
 * @param target 同龄翻滚各视角共用的逻辑像素面积。
 * @param material 当前视角的局部染色标注。
 * @returns 带有重心与凸包的翻滚纹理。
 */
function rollSurface(part: ISheetPiece, target: number, material: IMaterial): IView {
  return {
    ...surface(part, "Roll", target, material),
    ...rollGeometry(part)
  };
}

/**
 * 读取指定年龄的四动作与附属翻滚视图。顺序和物种动作标注一致，主图与降级图共用同一套坐标。
 * @param dir 当前物种的制图目录。
 * @param stage 年龄行，依次为幼年、成长及成年。
 * @param idle 原始待机姿势的逻辑面积。
 * @returns 四个动作部件以及同龄待机骨架需要应用的等比缩放系数。
 */
export default async function actionTiles(dir: string, stage: IAvatarProps["stage"], idle: number): Promise<IActionTiles> {
  const [
    plate,
    rotations
  ] = await Promise.all([
    actionSheet(dir),
    actionSheet(dir, true)
  ]);

  const poses = plate[stage];

  const views = rotations[stage];

  const rotation = Math.min(...views.map(view => {
    return capacity("Roll", view);
  }));

  // 允许伸展时露出的实色面积减少两成。仍放不下时缩小同龄整体，避免单独压扁长身形。
  const limit = Math.min(...actions.map((action, i) => {
    return action === "Roll" ? rotation : capacity(action, poses[i]);
  }));

  const target = Math.min(idle, limit / .8);

  const area = Math.min(rotation, target);

  const pieces = actions.map((action, i) => {
    const material = actionMaterial(dir, stage, action);

    const texture = action === "Roll"
      ? rollSurface(poses[i], area, material)
      : surface(poses[i], action, target, material);

    const piece: ITile = {
      id: `Base_Action${action}`,
      bone: "body",
      action,
      ...texture
    };

    if (action === "Roll") {
      piece.views = views.map((part, index) => {
        return rollSurface(part, area, actionMaterial(dir, stage, `Roll${index + 1}`));
      });
    }

    return piece;
  });

  return {
    pieces,
    scale: Math.sqrt(target / idle)
  };
}
