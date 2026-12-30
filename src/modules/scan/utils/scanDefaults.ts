import type IScanOptions from "../types/IScanOptions";

/**
 * 新建或重置扫描页时使用的默认参数，启用彩色增强、透视校正和自动纠偏。
 */
const scanDefaults: IScanOptions = {
  corners: null,
  perspective: true,
  mode: "color",
  shadow: 85,
  white: 70,
  clarity: 35,
  auto: true,
  angle: 0,
  turns: 0
};

export default scanDefaults;
