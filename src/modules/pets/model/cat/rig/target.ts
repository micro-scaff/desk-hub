/** 从步态、翻身或脸部接触点取得末端约束，足掌位置与骨链求解相互独立。 */
import stanceOffset from "../motion/stanceOffset";
import rollPaw from "./rollPaw";
import type skeleton from "./skeleton";

interface ITarget {
  root: [number, number];
  end: [number, number];
  ground: number;
  pressure: number;
  lift: number;
  grip: number;
  tilt: number;
}

/**
 * 指定每个掌心在猫局部空间中的位置，前掌抓挠时腕部绕面部滑动。
 * @param rig 当前姿态的骨架。
 * @param leg 四肢编号。
 * @returns 肩髋轴心、掌心以及手腕角与受力程度。
 */
export default function target(rig: ReturnType<typeof skeleton>, leg: string): ITarget {
  const {
    p, skull, flip, frontView
  } = rig;

  const front = leg[0] === "F";

  const near = leg[1] === "R";

  const root = rig.socket(leg);

  // 掉头先在纵深上区分前后掌，再转移左右支点，让迎面姿态能看清四足。
  const depth = frontView * (2 - frontView);

  const exchange = !front && !near ? 8 * Math.sin(frontView * Math.PI) ** 2 : 0;

  const lift = p[`ParamLift${leg}`] * (1 - depth) + exchange;

  const step = p[`ParamStep${leg}`] * (1 - depth);

  const pressure = p[`ParamPressure${leg}`];

  const reach = near ? (front ? p.paw : p.scratch) : 0;

  const plane = near ? 222 : 218.5;

  const ground = plane + ((front ? 222 : 201) - plane) * depth;

  const rest = front ? (near ? 158 : 178) : (near ? 77 : 101);

  const x = rest + step + stanceOffset(p, leg);

  const y = ground - lift;

  // 梳洗时折起前肘，掌心沿口鼻外侧上移。后掌触碰近侧耳根，给眼眶留出空间。
  const stroke = Math.max(-.12, reach - .7);

  const [
    jawX,
    jawY
  ] = front ? skull(9 - stroke * 108, 23 - stroke * 104) : skull(rig.stage === 0 ? -48 : -43, -17);

  const grip = Math.min(1, reach / (front ? .71 : 1));

  if (front && grip > 0) {
    root[0] -= 7 * grip;
    root[1] += (rig.stage === 0 ? 20 : 31) * grip;
  }

  // 离地和回落时先弯腕，掌尖越过承重脚后再沿外弧靠近面颊。
  const fold = front ? Math.sin(Math.PI * Math.min(1, grip * 2)) ** 2 : 0;

  const palmX = x + (jawX - x) * grip + (front ? 14 : -5) * Math.sin(Math.PI * grip) - 6 * fold;

  const palmY = y + (jawY - y) * grip - 5 * fold;

  const aim = 128 + (near ? -1 : 1) * (front ? 19 : 43);

  const [
    endX,
    endY
  ] = rollPaw(rig, leg, root, palmX + (aim - palmX) * frontView, palmY);

  const angle = Math.min(61, Math.max(-43, p[`ParamTilt${leg}`])) * .014 * (1 - depth);

  // 抓耳、洗脸和翻身时掌尖倒转，腕部随整条腿回转，避免网格在肩上方折回。
  const distance = Math.hypot(endX - root[0], endY - root[1]);

  const stir = Math.max(0, Math.min(1, (51 - distance) / 23)) * Math.min(1, lift / 14);

  const reachForward = front ? p.sprint * Math.min(1, lift / 24) * .34 : 0;

  const carry = Math.min(1, 3.7 * (grip + flip) + stir + .48 * p.drag + reachForward);

  const direction = Math.atan2(endX - root[0], endY - root[1]) + angle;

  const limb = front ? rig.spec.arm : rig.spec.haunch;

  const offset = (limb.toe - limb.axis[12] / 100) * limb.palm;

  const align = Math.asin(Math.min(.65, offset / Math.max(1, distance)));

  const tilt = angle + carry * (align - direction);

  return {
    root,
    end: [
      endX,
      endY
    ],
    ground,
    pressure,
    lift,
    grip,
    tilt
  };
}
