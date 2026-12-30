import poseFrame from "@/shared/avatar/poseFrame";
import stride from "@/modules/pets/live2d/motion/stride";

const lengths = {
  idle: 9,
  run: 0.6,
  rest: 24,
  feed: 3.2,
  pet: 2.2,
  play: 1,
  stretch: 3
};

function sample(pose, t, dog, duration) {
  const angle = (t * Math.PI * 2) / duration;

  if (pose === "run") {
    return {
      ...stride(dog ? "dog" : "cat", angle),
      ParamTongue: dog ? 0.36 : 0,
      ParamMouthOpenY: dog ? 0.48 : 0
    };
  }

  const m = poseFrame(pose, t);

  const wave = Math.sin(angle);

  const lift = (1 - Math.cos(angle)) * 0.5;

  // 每个动作内完成整数次呼吸和摆尾，循环时尾尖也自然接回起点。
  const breath = Math.sin(angle * (pose === "rest" ? 6 : (pose === "idle" ? 3 : 1)));

  const wag = angle * Math.max(1, Math.round(duration * (dog ? 2 : 1) / 3));

  const turn = m.gaze;

  const result = {
    ParamBreath: breath,
    ParamEyeLOpen: m.open,
    ParamEyeROpen: (pose === "idle" ? poseFrame(pose, t + 0.026) : m).open,
    ParamTongue: dog ? 0.49 + 0.065 * wave : 0,
    ParamMouthOpenY: dog ? 0.56 + 0.055 * wave : 0,
    ParamEyeBallX: turn,
    ParamEyeBallY: -0.28 * turn,
    ParamAngleX: turn * 0.68,
    ParamAngleY: wave * 0.15,
    ParamHeadX: turn * 4,
    ParamHeadY: wave * 1.8,
    ParamAngleZ: turn * 4 + wave * 2,
    ParamTail: Math.sin(wag) * 0.65,
    ParamTailTip: Math.sin(wag - 0.9) * 0.65,
    ParamEarL: m.ear * 6,
    ParamEarR: Math.max(0, 1 - Math.abs(t - 5.85) * 4) * Math.sin(t * 23) * 0.74
  };

  switch (pose) {
    case "rest": {
      return {
        ParamRest: 1,
        ParamEyeLOpen: 0,
        ParamEyeROpen: 0,
        ParamMouthOpenY: 0,
        ParamTongue: 0,
        ParamHeadY: 75 - 4 * Math.abs(m.roll) + breath * 1.9,
        ParamHeadX: 11 + 12 * m.roll,
        ParamHeadScale: 0.87,
        ParamAngleZ: 8 + 25 * m.roll,
        ParamAngleY: 0.26,
        ParamRoll: m.roll,
        ParamPitch: 8 * m.roll,
        ParamBreath: breath,
        ParamTail: 0.39 * breath,
        ParamTailTip: Math.sin(angle * 6 - 0.5) * 0.21,
        ParamStepFL: -16,
        ParamStepFR: 33,
        ParamTiltFL: -38 * m.roll,
        ParamTiltFR: 48 * m.roll,
        ParamLiftFL: 6 * Math.abs(m.roll),
        ParamLiftFR: 6 * Math.abs(m.roll)
      };
    }
    case "pet": {
      return {
        ...result,
        ParamSmile: 1,
        ParamBlush: 1,
        ParamHeadX: wave * 11 - 4,
        ParamHeadY: 2 + lift * 9,
        ParamAngleX: 0.56 * wave,
        ParamAngleY: -0.34,
        ParamAngleZ: wave * 12 - 4,
        ParamTail: wave * 0.55,
        ParamTailTip: lift - 0.5,
        ParamEarL: wave * 0.32,
        ParamEarR: -wave * 0.55
      };
    }
    case "feed": {
      return {
        ...result,
        ParamHeadY: -5 + 62 * m.nod,
        ParamHeadX: -2,
        ParamHeadScale: 0.91,
        ParamAngleY: 0.82 * m.nod,
        ParamFeed: 1,
        ParamMouthOpenY: 0.85 * m.lick,
        ParamTongue: m.lick,
        ParamSmile: 0.5,
        ParamEarL: 0.4 * m.lick,
        ParamEarR: 0.4 * m.lick,
        ParamEyeBallY: 0.75,
        ParamEyeLOpen: 0.95 - 0.37 * m.lick,
        ParamEyeROpen: 0.95 - 0.37 * m.lick
      };
    }
    case "play": {
      const reach = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.16) / 0.52))) ** 2;

      const ball = (t + 0.58) % 1;

      return {
        ...result,
        ParamPlay: 1,
        ParamReach: reach,
        ParamJump: -14 * m.hop,
        ParamHeadY: 10 * m.crouch + 3,
        ParamHeadX: -4,
        ParamAngleX: 0.65,
        ParamAngleY: 0.22,
        ParamAngleZ: 5 * wave,
        ParamHeadScale: 0.94,
        ParamBob: 9 * m.crouch,
        ParamStepFR: 45 * reach,
        ParamLiftFR: 39 * reach,
        ParamTiltFR: 47 * reach,
        ParamLiftFL: 8 * m.hop,
        ParamEyeBallX: 0.83,
        ParamEyeBallY: 0.86,
        ParamBallX: Math.sin(ball * Math.PI),
        ParamBallY: (1 - (1 - Math.abs(2 * ball - 1)) ** 2) * 0.81,
        ParamSmile: 1
      };
    }
    case "stretch": {
      return {
        ...result,
        ParamStretch: 1,
        ParamAngleZ: 6,
        ParamAngleY: 0.58,
        ParamHeadY: 34 + 35 * lift,
        ParamHeadX: 18 + lift * 7,
        ParamHeadScale: 0.87,
        ParamPitch: 12 + 7 * lift,
        ParamStepFL: 20 + 27 * lift,
        ParamStepFR: 28 + 25 * lift,
        ParamStepHL: -15,
        ParamStepHR: -35,
        ParamLiftHL: 12 * lift,
        ParamLiftHR: 12 * lift,
        ParamTiltFR: 16,
        ParamTail: lift * 0.55,
        ParamMouthOpenY: lift,
        ParamTongue: lift * 0.38
      };
    }
    default: {
      return result;
    }
  }
}

/**
 * 从共用动作节律烘焙标准 motion3 线性曲线，并剔除直线上的冗余关键点。
 * @param pose 动作 ID。
 * @param dog 是否使用小狗的频率和表情。
 * @returns 供模型和应用共同使用的动作资源。
 */
export default function motions(pose, dog) {
  const duration = pose === "run" && !dog ? 0.8 : lengths[pose];

  const fps = 30;

  const count = Math.round(duration * fps);

  const frames = Array.from(
      {
        length: count + 1
      },
      (_value, i) => {
        return sample(pose, i / fps, dog, duration);
      }
  );

  const curves = Object.keys(frames[0]).map(Id => {
    const values = frames.map(frame => {
      return Math.round(frame[Id] * 1000) / 1000;
    });

    const Segments = [
      0,
      values[0]
    ];

    for (let i = 1; i <= count; i++) {
      if (i < count && Math.abs(values[i - 1] + values[i + 1] - 2 * values[i]) < 0.00001) {
        continue;
      }

      Segments.push(0, Number((i / fps).toFixed(5)), values[i]);
    }

    return {
      Target: "Parameter",
      Id,
      Segments
    };
  });

  const total = curves.reduce((n, c) => {
    return n + (c.Segments.length - 2) / 3;
  }, 0);

  return {
    Version: 3,
    Meta: {
      Duration: duration,
      Fps: fps,
      Loop: true,
      AreBeziersRestricted: true,
      CurveCount: curves.length,
      TotalSegmentCount: total,
      TotalPointCount: total + curves.length,
      UserDataCount: 0,
      TotalUserDataSize: 0
    },
    Curves: curves
  };
}
