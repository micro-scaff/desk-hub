/** 在真实模型上叠加关节中心线和脸部投影网格，复用绘制帧的姿态。 */
import {
  useImperativeHandle,
  useRef
} from "react";
import type {
  JSX,
  Ref
} from "react";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import bonePaths from "./bonePaths";
import styles from "./CatBones.module.css";

interface IProps {
  ref: Ref<NonNullable<IAvatarProps["onCatFrame"]>>;
  facing?: IAvatarProps["facing"];
}

/**
 * 将骨架画在当前角色的坐标系中，仅在模型实际绘制时更新 SVG。
 * @param props 帧回调引用和与模型一致的朝向。
 * @returns 不拦截指针事件的骨架叠层。
 */
export default function CatBones(props: IProps): JSX.Element {
  const linesRef = useRef<SVGPathElement>(null);

  const dotsRef = useRef<SVGPathElement>(null);

  const gridRef = useRef<SVGPathElement>(null);

  const featuresRef = useRef<SVGPathElement>(null);

  useImperativeHandle(props.ref, () => {
    return parts => {
      const next = bonePaths(parts);

      linesRef.current?.setAttribute("d", next.lines);
      dotsRef.current?.setAttribute("d", next.dots);
      gridRef.current?.setAttribute("d", next.grid);
      featuresRef.current?.setAttribute("d", next.features);
    };
  }, []);

  return (
    <svg
      className={styles.bones}
      data-cat-bones
      data-left={props.facing === "left"}
      aria-hidden="true"
      viewBox="0 0 256 256">
      <path
        ref={gridRef}
        stroke="#50338e66" />

      <path
        ref={featuresRef}
        stroke="#13736b" />

      <path ref={linesRef} />

      <path
        ref={dotsRef}
        fill="#ffe788" />
    </svg>
  );
}
