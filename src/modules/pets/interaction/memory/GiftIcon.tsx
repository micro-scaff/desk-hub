/**
 * 在宠物赠礼时与庭院收藏中展示同一个彩色矢量图案。
 */
import type {
  JSX
} from "react";

import giftArt from "./giftArt";
import type TGift from "./TGift";

interface IProps {
  gift: TGift;
  size?: number;
}

/**
 * 图案由旁边的礼物名称提供文字说明，不参与点击命中。
 * @param props 绘制参数。
 * @param props.gift 礼物标识。
 * @param props.size 图案边长，单位为像素，默认 32。
 * @returns 可缩放的礼物图案。
 */
export default function GiftIcon({
  gift, size = 32
}: IProps): JSX.Element {
  const {
    color, body, detail, light
  } = giftArt[gift];

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      pointerEvents="none"
      viewBox="0 0 32 32"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none">
      <path
        d={body}
        stroke="#fff"
        strokeWidth={4} />

      <path
        d={detail}
        stroke="#fff"
        strokeWidth={3.8} />

      <path
        d={body}
        stroke="#473541"
        strokeWidth={1.8}
        fill={color} />

      <path
        d={detail}
        stroke="#473541"
        strokeWidth={1.6} />

      {light && (
        <path
          d={light}
          stroke="#fff"
          strokeWidth={2.2} />
      )}
    </svg>
  );
}
