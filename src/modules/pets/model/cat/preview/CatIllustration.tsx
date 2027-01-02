/** 在预览期间呈现奶糖的透明原画，解码失败时退回正常形象。 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import catArt from "../runtime/catArt";
import styles from "./CatIllustration.module.css";

interface IProps extends Pick<IAvatarProps, "stage" | "facing"> {
  children: JSX.Element;
}

/**
 * 将各阶段的落脚点对齐，保持外层桌面拖拽与朝向相互独立。
 * @param props 选中的阶段、朝向及加载失败时使用的原渲染器。
 * @returns 透明全身图或原来的动态形象。
 */
export default function CatIllustration(props: IProps): JSX.Element {
  const [
    status,
    setStatus
  ] = useState<"loading" | "ready" | "failed">("loading");

  if (status === "failed") {
    return props.children;
  }

  return (
    <span
      className={styles.cat}
      data-cat-art={props.stage}
      data-left={props.facing === "left"}
      aria-busy={status === "loading"}>
      <img
        src={catArt[props.stage].src}
        alt=""
        draggable={false}
        onLoad={() => {
          setStatus("ready");
        }}
        onError={() => {
          setStatus("failed");
        }} />
    </span>
  );
}
