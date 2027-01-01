/**
 * 将夜间寝具按 256 单位原画画幅分成两层，枕头在角色后方，盖被只遮住下缘。
 */
import {
  useId
} from "react";
import type {
  JSX
} from "react";

import type {
  IActor
} from "../index";
import styles from "./daily.module.css";

// 按各物种睡姿的口鼻高度让出空间，尤其避开小龟缩进壳下的眼睛。
const rise: Partial<Record<IActor["kind"], number>> = {
  penguin: 25,
  parrot: 17,
  hedgehog: 14,
  snake: 14,
  chick: 8,
  ferret: 9,
  fox: 9,
  "red-panda": 9,
  turtle: -4
};

/**
 * 枕头和被面均限制在宠物的点击框内，不扩大桌面占用区域。
 * @param props 当前夜间场景。
 * @param props.actor 角色在工作区内的中心和画幅尺寸。
 * @returns 两个透明、不可点击的寝具图层。
 */
export default function NightNest({
  actor
}: {actor: IActor}): JSX.Element {
  const id = useId();

  const {
    x, y, size, kind
  } = actor;

  const frame = {
    top: y - size / 2,
    left: x - size / 2,
    width: size,
    height: size
  };

  return (
    <>
      <svg
        role="presentation"
        aria-hidden="true"
        className={styles.pillow}
        style={frame}
        viewBox="0 0 256 256">
        <ellipse
          cx="128"
          cy="240"
          rx="120"
          ry="13"
          fill="#292653"
          opacity=".17" />

        <g
          stroke="#635782"
          strokeWidth="5.5"
          strokeLinejoin="round"
          strokeLinecap="round">
          <path
            d="M16 220Q4 209 14 187Q6 167 22 170L46 177Q128 163 210 177L234 170Q250 167 242 187Q252 209 240 220L238 240H18Z"
            fill="#fff3db" />

          <path
            d="M17 208Q32 226 128 218Q224 226 239 208L237 238H19Z"
            fill="#ebbbbe"
            stroke="none" />

          <path
            d="M18 181L33 190M238 181L223 190"
            stroke="#cb969d"
            strokeWidth="4" />
        </g>
      </svg>

      <svg
        role="presentation"
        aria-hidden="true"
        className={styles.quilt}
        style={frame}
        viewBox="0 0 256 256">
        <defs>
          <linearGradient
            id={id}
            x2="0"
            y2="1">
            <stop stopColor="#aea3ed" />

            <stop
              offset="1"
              stopColor="#7973c8" />
          </linearGradient>
        </defs>

        <g transform={`translate(0 250) scale(1 ${1 + (rise[kind] ?? 0) / 43}) translate(0 -250)`}>
          <g className={styles.fold}>
            <path
              d="M15 213Q23 195 47 207Q128 237 209 207Q233 195 241 213Q256 252 221 250H35Q0 252 15 213Z"
              fill={`url(#${id})`}
              stroke="#514672"
              strokeWidth="5.5" />

            <path
              d="M16 223Q7 214 18 206Q29 200 47 207Q128 234 209 207Q227 200 238 206Q249 214 240 223Q192 245 128 240Q64 245 16 223Z"
              fill="#d7d4ff"
              stroke="#62578e"
              strokeWidth="4.5" />

            <path
              d="M27 211Q128 247 229 211"
              fill="none"
              stroke="#fff7fa"
              strokeWidth="4"
              strokeLinecap="round" />

            <path
              d="M50 219L54 227L63 229L55 234L54 242L47 236L38 238L42 230L38 222L47 224Z M206 219L210 226L219 228L212 234L213 242L205 238L197 242L198 233L191 227L200 226Z"
              fill="#ffe697"
              stroke="#756091"
              strokeWidth="3"
              strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </>
  );
}
