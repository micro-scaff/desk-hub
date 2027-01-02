/** 绘制视线、眨眼及眉眼表情。 */
import type poseFrame from "../../avatar/poseFrame";
import type Painter from "./Painter";

function iris(p: Painter, cat: boolean, side: number, turn: number, motion: ReturnType<typeof poseFrame>): void {
  const {
    ctx, coat
  } = p;

  const {
    gaze, feed, hop, play, bat
  } = motion;

  const look = gaze * 3.4 + 2.4 * turn - side * (0.6 + 1.6 * feed) + 3.6 * play;

  const height = 4.3 * feed - 0.95 * Math.abs(gaze) - 1.4 * hop + play * (2.8 - 1.6 * Math.sin(2 * Math.PI * bat));

  // 虹膜跟随视线，眼白只在转向的背侧露出一线。
  ctx.save();
  ctx.translate(look * 0.53, height * 0.33);
  p.oval(0, -0.6, 15.2, 16.6, cat ? "#24252e" : "#482325");
  p.oval(0, 0, 13.8, 15.3, coat.eyes);
  p.oval(0, 0, 13.8, 15.3, p.wash(0, -15, 0, 16, "#21172feb", "#1e102200", cat ? "#d7ff9fb8" : "#ffb74abd"));
  p.paint("M-13 0 L-12 4 L-10 3 M-9 11 L-7 8 L-7 12 M-5 14 L-4 9 L-3 14 M-1 15 L0 10 L1 15 M2 14 L4 10 L4 14 M7 12 L7 9 L9 11 M10 6 L13 5 L12 8", "#fff4c854");
  const pupil = cat ? p.wash(0, -14, 0, 9, "#221f31", "#181c2a", "#1a3841")
    : p.wash(0, -14, 0, 9, "#351e29", "#241426", "#432630");

  const focus = Math.abs(gaze) * 0.46;

  p.oval(look * 0.47, -2 + height * 0.67, (cat ? 10 : 10.6) + focus, (cat ? 11.4 : 12.1) + focus, pupil);
  p.paint("M-10 8 Q-3 18 9 9 Q3 19 -10 8", "#fff0b88a");
  ctx.restore();

  // 角膜的反光受同一侧光源照亮，移动幅度小于瞳孔。
  ctx.save();
  ctx.translate(0.21 * look, 0.15 * height);
  p.paint("M-13 -4 C-11 -20 10 -19 13 -4 C8 -7 1 0 -13 -4", p.wash(0, -15, 0, -2, "#f3c6b287", "#c6c2ff12"));
  p.glow(-5, -8, 9, 9, "#fff1e89e");
  p.oval(-5, -8.4, 4.1, 4.5, "#fffef8");
  p.oval(6.6, 5.6, 2.1, 2.2, "#fff8e4");
  p.oval(-8, 7.2, 0.95, 1.1, cat ? "#ceffdd" : "#ffde8b");
  ctx.restore();
}

function eye(p: Painter, cat: boolean, side: number, turn: number, motion: ReturnType<typeof poseFrame>): void {
  const {
    ctx
  } = p;

  const {
    open
  } = motion;

  const center = 3.5 * (1 - open);

  ctx.scale(cat ? 1 : 0.94, 1);
  p.glow(0, -5 * open, 23, 13 + 9 * open, "#9441397e");
  p.oval(0, center + 1, 15.8, 17.2 * open, "#fff7e7");

  // 上眼睑先盖住高光，保留瞳孔形状。
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, center, 15.35, 16.8 * open, 0, 0, Math.PI * 2);
  ctx.clip();
  iris(p, cat, side, turn, motion);
  const lid = center - 16.8 * open;

  p.paint("M-16 -18 H16 V18 H-16Z", p.wash(0, lid, 0, lid + 9, "#2a151f70", "#2a151f00"));
  ctx.restore();

  ctx.translate(0, center);
  ctx.scale(side, open);
  p.paint(cat
    ? "M-15 -3 C-13 -21 9 -25 16 -10 L20 -12 Q19 -8 15 -6 L15 0 C12 -18 -8 -22 -15 -3"
    : "M-15 -3 C-13 -24 14 -23 15 -2 C11 -18 -8 -21 -15 -3", "#542a27");
}

/**
 * 根据动作绘制眼神、眉毛和面颊，眨眼时用眼睑遮盖虹膜。
 * @param p 当前角色的绘制器。
 * @param cat 猫咪的眼尾略翘。
 * @param motion 睁眼程度、目光和面颊表情。
 * @param turn 侧头时远眼的透视强度。
 * @returns {void} 无返回值。
 */
export default function drawEyes(p: Painter, cat: boolean, motion: ReturnType<typeof poseFrame>, turn = 0): void {
  const {
    ctx
  } = p;

  const {
    open, rest, pet, nuzzle, gaze
  } = motion;

  for (const side of [
    -1,
    1
  ]) {
    ctx.save();
    ctx.translate(side * ((cat ? 36 : 34) - 7 * turn), (cat ? 5 : 3) - (side > 0 ? 4 : 0) * turn);
    ctx.scale(1 - (side > 0 ? 0.32 : 0.03) * turn, 1);
    p.glow(side * 9, 20, 26, 13, "#ff7a7e80");
    p.glow(side * 9, 20, 16, 10, "#ffb39094");

    if (pet > 0.01) {
      ctx.save();
      ctx.globalAlpha *= 0.8 * pet + 0.2 * Math.abs(nuzzle);
      ctx.translate(side * 7, 17);
      p.glow(0, 0, 26, 15, "#fa5269");
      p.oval(0, 0, 13, 6.8, "#ff788983");
      p.line("M-5 -2 L-7 2 M1 -2 L-1 2 M7 -2 L5 2", "#ffded0", 1.9);
      ctx.restore();
    }

    ctx.save();
    ctx.scale(side, 1);

    const lift = Math.max(0, side * gaze);

    ctx.save();
    ctx.translate(0, -2.1 * lift);
    ctx.rotate(-0.08 * lift);

    if (cat) {
      p.paint("M-8 -23 Q-2 -29 6 -24 Q-5 -25 -8 -23", "#9b472882");
    } else {
      p.paint("M-8 -26 C-8 -33 7 -31 10 -24 Q9 -20 0 -23 Q-7 -21 -8 -26", "#fff2d2cf");
    }

    ctx.restore();

    if (cat) {
      p.line("M1 19 L-2 22 M6 19 L3 23 M11 19 L8 22", "#ce605564", 1.2);
    } else {
      p.oval(12, 18, 2, 1.2, "#fff6daab");
      p.oval(17, 17, 0.9, 0.9, "#fff6daab");
    }

    ctx.restore();

    if (open < 0.15 && pet > 0.5) {
      ctx.scale(side, 1 + 0.16 * Math.abs(nuzzle));
      p.paint("M-14 6 Q-3 -12 11 1 Q14 3 17 1 Q16 5 12 5 Q14 8 11 8 Q-1 -5 -12 8 Q-15 9 -14 6", "#542a2b");
    } else if (open < 0.15) {
      p.line(rest > 0.4 ? "M-12 4 Q0 15 12 4" : "M-12 7 Q-1 -6 12 7", "#522930", 3.4);
    } else {
      eye(p, cat, side, turn, motion);
    }

    ctx.restore();
  }
}
