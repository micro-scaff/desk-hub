/**
 * 头部中心、双眼尺寸、耳根位置与各物种能够到的球高。
 */
const anatomy = {
  rabbit: {
    x: 132,
    y: 128,
    eye: .98,
    ball: 72,
    gap: 33,
    ear: 27,
    top: -25
  },
  hamster: {
    x: 128,
    y: 132,
    eye: .88,
    ball: 22,
    gap: 35,
    ear: 51,
    top: -37
  },
  "guinea-pig": {
    x: 128,
    y: 131,
    eye: .89,
    ball: 56,
    gap: 37,
    ear: 58,
    top: -33
  },
  chinchilla: {
    x: 138,
    y: 118,
    eye: 1.02,
    ball: 72,
    gap: 31,
    ear: 44,
    top: -30
  }
};

export default anatomy;
