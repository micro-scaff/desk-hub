/**
 * 固定精确取点的四个移动方向，供按键匹配和界面提示共同使用。
 */
const cursorDirections = [
  "up",
  "down",
  "left",
  "right"
] as const;

export default cursorDirections;
