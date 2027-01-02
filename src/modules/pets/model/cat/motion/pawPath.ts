/** 依据每只脚自己的着地时刻计算支撑、提腕、跨步、落地和掌垫受力。 */
import type rhythm from "./rhythm";
import profiles from "../stages/profiles";
import pulse from "./pulse";

/**
 * 奔跑时两掌依次腾空，按各自的离地高度分配前后错位，支撑脚始终保持锁定。
 * @param p 本帧足端位置。
 * @param back 相对靠后的脚掌。
 * @param fore 相对靠前的脚掌。
 * @param span 原有两脚间距。
 * @returns {void} 无返回值。
 */
function separate(p: Record<string, number>, back: string, fore: string, span: number): void {
  const rear = p[`ParamLift${back}`];

  const front = p[`ParamLift${fore}`];

  const total = rear + front;

  const gap = span + p[`ParamStep${fore}`] - p[`ParamStep${back}`];

  // 临界距离附近逐渐接管，避免突然切换到限距时脚腕折返。
  const margin = Math.max(0, Math.min(1, (33 - gap) / 10));

  const space = (margin * Math.max(0, 33 - gap) - 5 * margin ** 2) / Math.hypot(7, total);

  p[`ParamStep${back}`] -= space * rear;
  p[`ParamStep${fore}`] += space * front;
}

/**
 * 支撑期精确抵消路线位移。回摆用两端速度连续的曲线，伸出时脚趾先于手腕落下。
 * @param p 当前关节参数。
 * @param tempo 步长及落地相位。
 * @param stage 年龄。
 * @param gain 起停时的权重。
 * @returns {void} 无返回值。
 */
export default function pawPath(p: Record<string, number>, tempo: ReturnType<typeof rhythm>, stage: number, gain: number): void {
  const {
    stride, landing, timing, cycle
  } = tempo;

  const {
    stance, offset
  } = timing;

  const profile = profiles[stage];

  const run = stance < .3;

  const quiet = stance > .63;

  for (const id of [
    "HR",
    "HL",
    "FR",
    "FL"
  ]) {
    const front = id[0] === "F";

    const near = id[1] === "R";

    const phase = cycle - landing[id];

    const t = phase - Math.floor(phase);

    const swing = Math.max(0, (t - stance) / (1 - stance));

    const lift = Math.sin(Math.PI * swing) ** 2;

    const hinge = Math.cos(Math.PI * swing);

    // 前掌着地先吸收冲量，后掌在支撑后半段逐渐发力。
    const support = Math.min(1, t / stance);

    const loading = support + (front ? .29 : -.25) * support * (1 - support);

    const pressure = Math.sin(Math.PI * loading) ** 2;

    const ahead = swing * swing * (3 - 2 * swing);

    // 同侧前足先行，后足再经过上一次前掌的落点。摆幅随年龄改变，静态地标也相应收放。
    const shift = offset < .4 ? ((1 - offset) * stride - (near ? 81 : 77)) * .5 * (front ? 1 : -1) : 0;

    const advance = stride * (ahead - t + stance * .5);

    const drive = Math.sin(2 * Math.PI * (t - stance / 2 - .5) + (front ? .93 : .51));

    const length = (front ? 1 : .87) * timing.lift * profile.lift;

    const lane = run ? 0 : (near ? 7 : -7);

    const clearance = quiet ? (near ? 17.2 : 11.7) : (near ? 21 : 15);

    const rise = Math.max(length + (near ? 3 : 0), clearance) * (1 + .1 * hinge);

    // 起跳时先蹬后腿，腾空后前腿伸向落点。先收腕再舒展，最后沿原切速接地。
    const extension = run ? pulse(front ? 1 - swing : swing, 0, .255, .29, .63) : 0;

    const lengthX = (near ? 44 : 40) * (.82 + .18 * profile.extension) * (front ? 1 : -1);

    const base = rise * (run ? lift : lift * (1.64 - .64 * lift));

    const height = base + (profile.lift * (front ? 44 : 39) - base) * extension;

    const curl = (front ? 14 + 42 * hinge : 10 + 31 * hinge) * lift;

    const toe = curl * (quiet ? .56 : 1) * (1 - extension) + extension * (front ? -14 : 27);

    p[`ParamStep${id}`] = (shift + lane + advance + (lengthX - advance) * extension) * gain;
    p[`ParamLift${id}`] = height * gain;
    p[`ParamTilt${id}`] = toe * gain;
    p[`ParamPressure${id}`] = pressure * gain;
    p[`ParamDrive${id}`] = drive * (quiet ? .68 : 1) * gain;
  }

  if (stance < .3) {

    // 收腹时中间两脚往外展开也会影响外侧的脚掌，在三组相邻关节间传递修正。
    for (let i = 0; i < 3; i++) {
      separate(p, "HR", "HL", 24);
      separate(p, "FR", "FL", 20);
      separate(p, "HL", "FR", 57);
    }
  } else {
    separate(p, "HR", "FR", 81);
    separate(p, "HL", "FL", 77);
  }
}
