/** 养成页和桌面共用的宠物角色，使用透明图集切换姿态与跑动帧。 */
import type {
  CSSProperties,
  JSX
} from "react";

import {
  Heart,
  Sparkles
} from "lucide-react";

import type IAvatarProps from "../../../contracts/IAvatarProps";
import gestures from "../Gestures.module.css";
import styles from "./PetActor.module.css";

/**
 * 显示一只带地面阴影的宠物。朝向翻转与逐帧动画分别在两层上执行。
 * @param props 角色的外观和动作。
 * @param props.kind 选取猫咪或狗狗所在的图集行。
 * @param props.pose 当前动作。
 * @param props.stage 成长阶段，成年后显示星光。
 * @param props.scene 根据展示场景校准图集。
 * @param props.paused 暂停循环动作。
 * @param props.reduced 在减少动态模式下保留静态姿势。
 * @param props.preview 在预览中补充庭院和桌面提供的抚摸反馈。
 * @param props.facing 跑动朝向，默认向右。
 * @param props.watercolor 选用水彩款的四足步态。
 * @param props.gait 漫游路线提供的步态周期。
 * @returns 填满外部正方形容器的宠物动画。
 */
export default function PetActor({
  kind, pose, stage, scene, paused, reduced, preview, facing = "right", watercolor, gait
}: IAvatarProps & {watercolor?: boolean}): JSX.Element {
  return (
    <span
      className={styles.actor}
      data-scene={scene}
      data-paused={paused || reduced}
      data-facing={facing}
      data-pose={pose}
      data-watercolor={watercolor}
      style={gait && pose === "run" ? {
        "--step-period": `${gait.period}ms`
      } as CSSProperties : undefined}
      aria-hidden="true">
      <span
        className={`${styles.sprite} ${gestures.subject}`}
        data-pose={pose}
        data-kind={kind} />

      {preview && pose === "pet" && <Heart className={gestures.heart} />}
      {stage === 2 && <Sparkles className={styles.stars} />}
    </span>
  );
}
