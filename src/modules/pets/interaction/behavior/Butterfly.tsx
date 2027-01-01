/**
 * 日常场景中轻拍翅膀的小蝴蝶，外层沿用桌面道具的位移和生命周期。
 */
import {
  createLucideIcon
} from "lucide-react";
import type {
  LucideIcon
} from "lucide-react";

import styles from "./daily.module.css";

/**
 * 翅膀围绕虫身收拢，轮廓采用固定深色以便在不同桌面背景下辨认。
 */
const Butterfly: LucideIcon = createLucideIcon("Butterfly", [
  [
    "path",
    {
      key: "wings",
      className: styles.wings,
      d: "M12 12C8 5 1 2 1.5 7Q1.5 12 6 14C0 19 8 24 12 15C16 24 24 19 18 14Q22.5 12 22.5 7C23 2 16 5 12 12Z",
      fill: "#ffb1c5",
      stroke: "#5b4072",
      strokeWidth: "1.5"
    }
  ],
  [
    "path",
    {
      key: "spots",
      className: styles.wings,
      d: "M5 8L8.5 11M19 8L15.5 11M7 17H8M17 17H16",
      stroke: "#fff2ae",
      strokeWidth: "2.3"
    }
  ],
  [
    "path",
    {
      key: "body",
      d: "M12 16V11M9 4Q12 5 12 10Q12 5 15 4",
      fill: "none",
      stroke: "#50375f",
      strokeWidth: "1.8"
    }
  ]
]);

export default Butterfly;
