import type TPetDefinition from "@/modules/pets/species/TPetDefinition";

import shadow from "../shadow.ts";
import type {
  IArt
} from "../types.ts";

const acorn = `<path d="M-2 -4C-15 1 -21 16 -17 28Q-10 39 13 33C22 30 18 9 8 3Z" fill="#eea442" stroke="#753831" stroke-width="2.6"/>
   <path d="M-12 21 Q-10 7 -3 4Q-10 12 -7 23 M-1 18L0 10" fill="#ffdf81"/>
   <path d="M13 18Q8 8 7 7 M4 21Q8 10 1 6" fill="none" stroke="#cb6435" stroke-width="1.8"/>
   <path d="M-20 25Q-1 15 19 25Q24 43 0 45Q-21 44 -20 25" fill="#a35433" stroke="#692e31" stroke-width="2.5"/>
   <path d="M-19 27Q-2 20 19 27 M-14 32L-11 34L-8 31 M-6 28L-3 30L0 27 M4 32L7 34L10 31 M-5 37L-2 39L2 36" fill="none" stroke="#f3b261" stroke-width="2.2"/>
   <path d="M1 45Q2 51 9 51" fill="none" stroke="#694133" stroke-width="5"/>`;

const cup = `<linearGradient id="jar" x2=".25" y2="1"><stop stop-color="#aec97b"/><stop offset="1" stop-color="#44958a"/></linearGradient>
   <path d="M-19 2H19C22 8 28 35 0 35C-26 35 -24 13 -19 2Z" fill="url(#jar)" stroke="#593743" stroke-width="2.7"/>
   <path d="M-10 19 Q-15 28 -1 29Q11 28 12 19" stroke="#22695e" stroke-width="2" fill="none"/>
   <path d="M-21 2Q-19 -8 0 -7Q20 -7 21 2Q21 8 11 8Q12 16 8 16Q4 16 4 9Q-20 11 -21 2Z" fill="#ffb334" stroke="#a3542b" stroke-width="2.4"/>
   <ellipse rx="17" ry="4.5" cy=".6" fill="#ee8735"/>
   <path d="M-13 1Q-7 -3 -4 -2M10 2L13 1" stroke="#fff2a3" stroke-width="2.4"/>
   <path d="M-3 20C-3 15 3 15 3 20C9 18 11 23 5 25C9 30 3 32 0 27C-3 32 -8 30 -5 25C-10 23 -9 18 -3 20" fill="#fffae6"/>
   <circle cy="23" r="2.8" fill="#ffb742"/>`;

/**
 * 分开绘制带壳橡实与蜜杯。舌尖单列一层，舔到花蜜时越过杯沿。
 * @param glider 是否绘制蜜杯。
 * @param rig 图集收集器。
 * @returns {void} 无返回值。
 */
function forage(glider: boolean, rig: IArt): void {
  rig.add("Treat", [
    -27,
    -10,
    54,
    67
  ], glider ? cup : acorn);

  if (glider) {
    rig.add("Tongue", [
      -11,
      -5,
      22,
      31
    ], `<path d="M-6 1Q1 -2 6 1C7 8 9 21 1 22C-7 23 -8 11 -6 1Z" stroke="#873948" stroke-width="2.1" fill="url(#pink)"/>
      <path d="M0 3Q-1 8 1 11" fill="none" stroke="#be5465" stroke-width="1.5"/>
      <ellipse cx="2" cy="17" rx="1.4" ry="2" fill="#ffeee6"/>`);
  }
}

/**
 * 绘制松鼠抛接的带叶松果和蜜袋鼯攀援采星的木架。
 * @param rig 图集收集器。
 * @param motion 进食和玩耍模板。
 * @returns {void} 无返回值。
 */
export default function props(rig: IArt, motion: TPetDefinition<"canopy">["motion"]): void {
  const {
    add
  } = rig;

  forage(motion.feed === "sugar-glider", rig);

  if (motion.play === "sugar-glider") {
    add("Branch", [
      -32,
      -170,
      62,
      188
    ], `<path d="M-20 4Q-4 -16 -9 -74L-15 -118L-1 -129L3 -94L14 -123L19 -120Q2 -67 8 -26L19 4Z"
      fill="#bd7645" stroke="#763f38" stroke-width="3"/>
      <path d="M-6 -111Q-1 -90 -2 -68 M-3 -47Q0 -24 -7 -7 M-4 -58l1 6" stroke="#f8c682" stroke-width="3" fill="none"/>
      <path d="M-12 -123Q-26 -142 -20 -154Q-1 -144 -7 -120 M12 -110Q5 -132 26 -138Q29 -118 12 -110" fill="#9acc61" stroke="#547047" stroke-width="2.5"/>
      <path d="M-15 -140L-8 -121M21 -130L13 -115" stroke="#e3eb9c" stroke-width="2.3"/>
      <path d="M0 -121Q-3 -161 -24 -155" stroke="#82493a" stroke-width="3" fill="none"/>`);
    add("Star", [
      -26,
      -26,
      52,
      52
    ], `<path d="M-3 -18 Q0 -25 3 -18 L8 -8 L20 -6Q25 -5 19 0L12 7L14 17 Q15 23 8 19L0 15L-9 19Q-15 23 -14 16 L-12 7L-20 -1Q-25 -6 -18 -7L-8 -8Z"
      fill="#ffbb32" stroke="#984829" stroke-width="2.6"/>
      <path d="M0 -17L5 -5L17 -4L7 3L0 13L-7 4L-16 -4L-5 -5Z" fill="#ffe572"/>
      <path d="M-3 -6L0 -13M-13 -3L-8 -4" stroke="#fff7ce" stroke-width="2.7"/>
      <path d="M-5 1L-5 3M5 1L5 3M-2 5Q0 8 2 5" stroke="#784335" stroke-width="2.1" fill="none"/>`);
    add("Twinkle", [
      -33,
      -32,
      66,
      61
    ], `<path d="M-24 -22L-28 -28M-14 -24L-14 -30M20 -15L26 -21M23 0L29 2" stroke="#ed9030" stroke-width="3.2"/>
      <path d="M-21 6Q-22 15 -30 16 Q-22 16 -21 25Q-20 16 -13 16Q-20 15 -21 6" fill="#ffdb40" stroke="#e88b22"/>`);
  } else {
    shadow(add, "ConeShadow", 24, 7, 3);
    add("PineCone", [
      -24,
      -32,
      48,
      64
    ], `<path d="M-2 -15Q-22 -14 -20 -28 Q-4 -28 -2 -15M2 -15Q3 -32 18 -29Q20 -17 2 -15Z" fill="#91cd5d" stroke="#4b683a" stroke-width="2.2"/>
      <path d="M0 -12L-13 -23 M1 -12L12 -24" stroke="#457342" stroke-width="1.7"/>
      <path d="M0 -15Q-16 -17 -16 -5 Q-22 -3 -16 5Q-16 16 -8 17 Q-6 25 0 26 Q6 25 8 17Q16 15 16 6Q21 -1 16 -6Q13 -17 0 -15Z" fill="#aa5830" stroke="#662f34" stroke-width="2.7"/>
      <path d="M-14 -6Q-7 -8 -6 -12Q0 -7 6 -12Q10 -6 15 -6 M-17 0Q-12 6 -7 -1 Q0 6 7 -1Q12 4 16 0 M-13 8Q-8 12 0 6Q7 12 13 8 M-7 15Q0 21 7 15" fill="none" stroke="#663837" stroke-width="2.2"/>
      <path d="M-12 -9Q-10 -12 -7 -13M-4 -6Q0 -8 4 -7M-13 -3L-10 -3 M-10 5L-7 4M2 13L5 13M-2 21L2 21" stroke="#ffd58a" stroke-width="2.3"/>`);
  }
}
