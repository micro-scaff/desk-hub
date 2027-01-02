/** 将附加视角放入主图集，在不缩减原有分件精度的前提下重排空白。 */

/**
 * 维护各列已用的最低边缘。候选位置取每个台阶起点，选最低且最靠左的可用空间。
 * @param boxes 已按边长排好的带间距矩形。
 * @param size 图集边长。
 * @param gap 相邻画面之间的透明像素数。
 * @returns 所有矩形都能完整装入时返回真。
 */
function place(boxes, size, gap) {
  const skyline = new Uint16Array(size);

  const edges = new Set([
    0
  ]);

  for (const {
    item, width, height
  } of boxes) {
    let left = 0;

    let top = size;

    for (const x of edges) {
      const end = x + width + gap;

      let y = end > size ? size : 0;

      for (let i = x; i < end && y <= top; i++) {
        y = Math.max(y, skyline[i]);
      }

      if (y < top || (y === top && x < left)) {
        top = y;
        left = x;
      }
    }

    if (top + height + gap > size) {
      return false;
    }

    const right = left + width + gap;

    edges.add(right);
    skyline.fill(top + height + gap, left, right);
    item.frame = [
      left + gap / 2,
      top + gap / 2,
      width,
      height
    ];
  }

  return true;
}

/**
 * 保持所有旧分层与动作的原装箱尺寸。空间紧张时只降低新增视角的采样密度。
 * @param entries 已按原有规则定好纹理尺寸的顶层部件。
 * @param size 图集边长。
 * @returns 需要合成的完整纹理列表，视角坐标同步回填到所属的翻滚部件。
 */
export default function packViews(entries, size) {
  const base = entries.map(item => {
    return {
      item,
      width: item.frame[2],
      height: item.frame[3]
    };
  });

  const views = entries.flatMap(item => {
    return item.views ?? [];
  });

  for (let percent = 100; percent >= 60; percent -= 4) {
    const extra = views.map(item => {
      return {
        item,
        width: Math.round(item.width * percent / 100),
        height: Math.round(item.height * percent / 100)
      };
    });

    const boxes = [
      ...base,
      ...extra
    ];

    boxes.sort((a, b) => {
      return b.height - a.height || b.width - a.width;
    });

    if (place(boxes, size, 10)) {
      return [
        ...entries,
        ...views
      ];
    }
  }

  throw new Error("翻滚画面无法装箱，请检查单体轮廓和原画尺寸");
}
