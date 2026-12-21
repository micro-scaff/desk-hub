import type IScanOptions from "../types/IScanOptions";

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
